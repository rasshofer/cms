import { mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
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
import { generateTypes, pageKey } from './lib/typegen.js';
import { createWatch } from './lib/watch.js';
import type { PageAt, PagesMatching, PageUrl } from './lib/typed.js';
import {
  templateContext,
  type Options,
  type PartialOptions,
} from './lib/types.js';

export type { File } from './lib/file.js';
export type { FilePage } from './lib/file-page.js';
export type { Image } from './lib/image.js';
export type { RenderResult } from './lib/output.js';
export type { Page } from './lib/page.js';
export type {
  MatchingUrl,
  PageAt,
  PagesMatching,
  PageUrl,
  TemplateName,
  TemplatePage,
} from './lib/typed.js';
export type {
  Options,
  PartialOptions,
  ShortcodeHandler,
  TemplateContext,
  VirtualPageProperties,
} from './lib/types.js';
export { templateContext } from './lib/types.js';
export type { VirtualPage } from './lib/virtual-page.js';
export type { Watcher, WatchOptions } from './lib/watch.js';

/**
 * Registry for generated types (see the `types` option), filled via module
 * augmentation:
 *
 * ```ts
 * declare module 'cms' {
 *   interface Register {
 *     pages: { '/': { template: 'home'; fields: { title: string }; … } };
 *     templates: { home: { … } };
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

export type Cms = {
  get: () => FilePage | undefined;
  config: () => Options;
  render: () => Promise<RenderResult>;
  page: <Url extends PageUrl>(url: Url) => PageAt<Url>;
  pages: <Pattern extends string>(pattern: Pattern) => PagesMatching<Pattern>[];
  types: () => string;
};

const flatten = (page: Page): Page[] => [
  page,
  ...page.children.flatMap(flatten),
];

const matches = (pattern: string, url: string): boolean => {
  const patternSegments = pattern.split('/');
  const urlSegments = url.split('/');

  return (
    patternSegments.length === urlSegments.length &&
    patternSegments.every((segment, index) =>
      segment.startsWith('$')
        ? urlSegments[index] !== ''
        : segment === urlSegments[index],
    )
  );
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

const expandShortcodes = (
  input: string,
  context: Page,
  options: Options,
): string =>
  parse(
    input,
    mapValues(
      options.shortcodes,
      (handler): ShortcodeCallback =>
        (attrs) =>
          handler(attrs, context),
    ),
  );

const compileTemplate = (
  template: string,
  page: Page,
  site: Cms,
): Promise<string> => {
  const options = site.config();
  const merged = merge({}, page, options.globals, options.addons);
  const locals = merge({}, merged, {
    shortcodes: (input: string, context: Page = merged) =>
      expandShortcodes(input, context, options),
  });

  return options.template(template, {
    ...locals,
    [templateContext]: {
      page,
      site,
      shortcodes: (input, context = page) =>
        expandShortcodes(input, context, options),
    },
  });
};

const renderPage = async (
  page: Page,
  site: Cms,
  result: RenderResult,
  outputs: Set<string>,
): Promise<void> => {
  const options = site.config();
  await mkdir(dirname(page.output), { recursive: true });

  const template = findMatchingTemplate(page, options);
  const compiled = await compileTemplate(template, page, site);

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
    page.children.map((child) => renderPage(child, site, result, outputs)),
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

  const requireGenesis = (): Page => {
    if (!genesis) {
      throw new Error('Missing genesis page.');
    }
    return genesis;
  };

  const site: Cms = {
    get: () => genesis,
    config: () => config,
    page: <Url extends PageUrl>(url: Url) => {
      const page = flatten(requireGenesis()).find(
        (item) => pageKey(item) === url,
      );

      if (!page) {
        throw new Error(`Missing page: ${url}`);
      }

      return page as PageAt<Url>;
    },
    pages: <Pattern extends string>(pattern: Pattern) =>
      flatten(requireGenesis()).filter((item) =>
        matches(pattern, pageKey(item)),
      ) as PagesMatching<Pattern>[],
    types: () => generateTypes(requireGenesis()),
    render: async () => {
      const genesis = requireGenesis();

      if (!config.incremental) {
        await rm(config.paths.output, { recursive: true, force: true });
      }

      const result: RenderResult = {
        pages: { written: 0, unchanged: 0 },
        files: { copied: 0, unchanged: 0 },
        removed: 0,
      };
      const outputs = new Set<string>();

      await renderPage(genesis, site, result, outputs);
      result.removed = await prune(config.paths.output, outputs);

      if (config.types) {
        const file = resolve(config.types);
        await mkdir(dirname(file), { recursive: true });
        await writeIfChanged(file, generateTypes(genesis));
      }

      return result;
    },
  };

  return site;
};

/**
 * Builds on every change of content, templates, or `include`d paths (and once
 * initially) until `close()` is called
 */
export const watch = createWatch(cms);

export default cms;
