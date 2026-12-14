#!/usr/bin/env node

import { existsSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { error, info, success } from 'leprechaun';
import cms, { watch, type PartialOptions, type RenderResult } from './cms.js';

const configFile = resolve(process.cwd(), 'cms.js');

const count = (value: number, noun: string): string =>
  `${value} ${noun}${value === 1 ? '' : 's'}`;

const summary = ({ pages, files, removed }: RenderResult): string =>
  `${count(pages.written, 'page')} written (${pages.unchanged} unchanged), ` +
  `${count(files.copied, 'file')} copied (${files.unchanged} unchanged), ` +
  `${count(removed, 'stale file')} removed.`;

// The modification time is part of the URL, so a changed config is imported
// again (Node.js caches modules by URL) while an unchanged one is reused
const readCustomConfig = async (): Promise<PartialOptions> => {
  if (!existsSync(configFile)) {
    return {};
  }

  const url = pathToFileURL(configFile);
  url.searchParams.set('v', String(statSync(configFile).mtimeMs));
  const config = await import(url.href);

  return config.default ?? {};
};

const build = async (): Promise<void> => {
  const result = await cms(await readCustomConfig()).render();

  success(`Done. ${summary(result)}`);
};

// Writes the types without building (`cms types`)
const types = async (): Promise<void> => {
  const config = await readCustomConfig();
  const file = resolve(config.types ?? 'cms-env.d.ts');

  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, cms(config).types());

  success(`Types written to ${file}.`);
};

// Builds on every change until the process is stopped (`cms watch`)
const watchForChanges = (): void => {
  watch(readCustomConfig, {
    include: [configFile],
    onBuild: (result, { duration, changes }) => {
      const changed = changes.length
        ? ` after changes to ${changes
            .map((path) => relative(process.cwd(), path))
            .join(', ')}`
        : '';
      success(
        `Built in ${Math.round(duration)} ms${changed}. ${summary(result)}`,
      );
    },
    onError: (err) => {
      error('Error.');
      console.error(err);
    },
  });

  info('Watching for changes (press Ctrl+C to stop)…');
};

try {
  switch (process.argv[2]) {
    case 'types':
      await types();
      break;
    case 'watch':
      watchForChanges();
      break;
    default:
      await build();
  }
} catch (err) {
  error('Error.');
  console.error(err);
  process.exitCode = 1;
}
