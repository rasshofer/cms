import { existsSync } from 'node:fs';
import { basename, relative, resolve, sep } from 'node:path';
import naturalSort from 'javascript-natural-sort';
import { parseContentFile, parseIndex, stripIndex } from './content.js';
import { Item } from './item.js';
import type { Options } from './types.js';

export class File extends Item {
  declare file: string;

  constructor(file: string, options: Options) {
    super(file);

    this.index = parseIndex(basename(this.file));
    this.visible = this.index > 0;
    this.invisible = !this.visible;
    this.identifier = relative(options.paths.content, this.file)
      .split(sep)
      .map(stripIndex)
      .join('/');
    this.url = `${options.base}/${this.identifier}`;
    this.output = resolve(options.paths.output, this.identifier);

    const content = options.extensions.content
      .map((extension) => `${this.file}.${extension}`)
      .filter((candidate) => existsSync(candidate))
      .sort(naturalSort)[0];

    if (content) {
      Object.assign(this, parseContentFile(content, options));
    }
  }
}
