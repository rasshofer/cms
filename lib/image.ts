import { readFileSync } from 'node:fs';
import { imageSize } from 'image-size';
import { File } from './file.js';
import type { Options } from './types.js';

export class Image extends File {
  declare width?: number;
  declare height?: number;

  constructor(file: string, options: Options) {
    super(file, options);

    const dimensions = imageSize(readFileSync(this.file));

    this.width = dimensions.width;
    this.height = dimensions.height;
  }
}
