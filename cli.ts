#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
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

try {
  const { pages, files, removed } = await cms(
    await readCustomConfig(),
  ).render();

  success(
    `Done. ${count(pages.written, 'page')} written (${pages.unchanged} unchanged), ` +
      `${count(files.copied, 'file')} copied (${files.unchanged} unchanged), ` +
      `${count(removed, 'stale file')} removed.`,
  );
} catch (err) {
  error('Error.');
  console.error(err);
  process.exitCode = 1;
}
