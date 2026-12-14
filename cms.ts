import { mkdir, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { globSync } from 'glob';
import naturalSort from 'javascript-natural-sort';
import { mapValues, merge, mergeWith } from 'lodash-es';
import { parse, type ShortcodeCallback } from 'shortcodes';
import { globOptions } from './lib/content.js';
import { defaults } from './lib/defaults.js';
import { FilePage } from './lib/file-page.js';
import {
  copyIfChanged,
  prune,
  writeIfChanged,
  type RenderResult,
} from './lib/output.js';
import type { Page } from './lib/page.js';
import type { Options, PartialOptions } from './lib/types.js';

export type { File } from './lib/file.js';
export type { FilePage } from './lib/file-page.js';
export type { Image } from './lib/image.js';
export type { RenderResult } from './lib/output.js';
export type { Page } from './lib/page.js';
export type {
  Options,
  PartialOptions,
  ShortcodeHandler,
  VirtualPageProperties,
} from './lib/types.js';
export type { VirtualPage } from './lib/virtual-page.js';

export type Cms = {
  get: () => FilePage | undefined;
  config: () => Options;
  render: () => Promise<RenderResult>;
};

const findMatchingTemplate = (page: Page, options: Options): string => {
  const [template] = globSync(
    `${page.template}.+(${options.extensions.templates.join('|')})`,
    { ...globOptions, cwd: options.paths.templates },
  ).sort(naturalSort);

  if (!template) {
    throw new Error(`Missing template: ${page.template}`);
  }

  return template;
};

const compileTemplate = (
  template: string,
  page: Page,
  options: Options,
): Promise<string> => {
  const merged = merge({}, page, options.globals, options.addons);
  const locals = merge({}, merged, {
    shortcodes(input: string, context: Page = merged) {
      return parse(
        input,
        mapValues(
          options.shortcodes,
          (handler): ShortcodeCallback =>
            (attrs) =>
              handler(attrs, context),
        ),
      );
    },
  });

  return options.template(template, locals);
};

const renderPage = async (
  page: Page,
  options: Options,
  result: RenderResult,
  outputs: Set<string>,
): Promise<void> => {
  await mkdir(dirname(page.output), { recursive: true });

  const template = findMatchingTemplate(page, options);
  const compiled = await compileTemplate(template, page, options);

  outputs.add(page.output);
  if (await writeIfChanged(page.output, compiled)) {
    result.pages.written += 1;
  } else {
    result.pages.unchanged += 1;
  }

  await Promise.all(
    page.files.map(async (file) => {
      outputs.add(file.output);
      if (await copyIfChanged(file.file, file.output)) {
        result.files.copied += 1;
      } else {
        result.files.unchanged += 1;
      }
    }),
  );
  await Promise.all(
    page.children.map((child) => renderPage(child, options, result, outputs)),
  );
};

const cms = (custom: PartialOptions = {}): Cms => {
  // Arrays (e.g. extension lists) replace the defaults instead of being
  // merged index by index
  const config: Options = mergeWith({}, defaults, custom, (_, value) =>
    Array.isArray(value) ? value : undefined,
  );

  const genesis = FilePage.generatePageFromDirectory(
    config.paths.content,
    config,
  );

  return {
    get: () => genesis,
    config: () => config,
    render: async () => {
      if (!genesis) {
        throw new Error('Missing genesis page.');
      }

      if (!config.incremental) {
        await rm(config.paths.output, { recursive: true, force: true });
      }

      const result: RenderResult = {
        pages: { written: 0, unchanged: 0 },
        files: { copied: 0, unchanged: 0 },
        removed: 0,
      };
      const outputs = new Set<string>();

      await renderPage(genesis, config, result, outputs);
      result.removed = await prune(config.paths.output, outputs);

      return result;
    },
  };
};

export default cms;
