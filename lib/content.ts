import { readFileSync } from 'node:fs';
import { globSync } from 'glob';
import naturalSort from 'javascript-natural-sort';
import { camelCase } from 'lodash-es';
import { fileTypes, type Options } from './types.js';

// Keep matching case-sensitive on every platform (glob defaults to
// case-insensitive matching on macOS and Windows)
export const globOptions = { absolute: true, nocase: false } as const;

export const parseIndex = (name: string): number =>
  Number.parseInt(/^(\d+)-/.exec(name)?.[1] ?? '', 10) || 0;

export const stripIndex = (name: string): string => name.replace(/^\d+-/, '');

export const parseContentFile = (
  file: string,
  options: Options,
): Record<string, string> =>
  Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(options.separators.line)
      .map((line) => {
        const [key = '', ...values] = line.split(options.separators.values);
        return [
          camelCase(key.trim()),
          values.join(options.separators.values).trim(),
        ];
      }),
  );

export const findContentFile = (
  directory: string,
  options: Options,
): string | undefined => {
  const content = options.extensions.content.join('|');
  const files = fileTypes.flatMap((type) => options.extensions[type]).join('|');

  return globSync(`*.+(${content})`, {
    ...globOptions,
    cwd: directory,
    ignore: `*.+(${files}).+(${content})`,
  }).sort(naturalSort)[0];
};
