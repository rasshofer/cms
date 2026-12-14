#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { error, success } from 'leprechaun';
import cms, { type PartialOptions } from './cms.js';

const readCustomConfig = async (): Promise<PartialOptions> => {
  const file = resolve(process.cwd(), 'cms.js');

  if (!existsSync(file)) {
    return {};
  }

  const config = await import(pathToFileURL(file).href);

  return config.default ?? {};
};

try {
  await cms(await readCustomConfig()).render();
  success('Done.');
} catch (err) {
  error('Error.');
  console.error(err);
  process.exitCode = 1;
}
