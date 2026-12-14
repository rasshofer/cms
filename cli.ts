#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { error, success } from 'leprechaun';
import cms, { type PartialOptions } from './cms.js';

const count = (value: number, noun: string): string =>
  `${value} ${noun}${value === 1 ? '' : 's'}`;

const readCustomConfig = async (): Promise<PartialOptions> => {
  const file = resolve(process.cwd(), 'cms.js');

  if (!existsSync(file)) {
    return {};
  }

  const config = await import(pathToFileURL(file).href);

  return config.default ?? {};
};

const build = async (config: PartialOptions): Promise<void> => {
  const { pages, files, removed } = await cms(config).render();

  success(
    `Done. ${count(pages.written, 'page')} written (${pages.unchanged} unchanged), ` +
      `${count(files.copied, 'file')} copied (${files.unchanged} unchanged), ` +
      `${count(removed, 'stale file')} removed.`,
  );
};

// Writes the types without building (`cms types`)
const types = async (config: PartialOptions): Promise<void> => {
  const file = resolve(config.types ?? 'cms-env.d.ts');

  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, cms(config).types());

  success(`Types written to ${file}.`);
};

try {
  const config = await readCustomConfig();

  if (process.argv[2] === 'types') {
    await types(config);
  } else {
    await build(config);
  }
} catch (err) {
  error('Error.');
  console.error(err);
  process.exitCode = 1;
}
