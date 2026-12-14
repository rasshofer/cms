import { closeSync, openSync, readFileSync, readSync } from 'node:fs';
import { imageSize } from 'image-size';
import { File } from './file.js';
import type { Options } from './types.js';

// Dimensions are located at the start of image files, so there is no need to
// read entire (potentially huge) files
const headerSize = 512 * 1024;

const readHeader = (file: string): Uint8Array => {
  const fd = openSync(file, 'r');

  try {
    const buffer = Buffer.alloc(headerSize);
    const bytesRead = readSync(fd, buffer, 0, headerSize, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    closeSync(fd);
  }
};

const readDimensions = (file: string) => {
  try {
    return imageSize(readHeader(file));
  } catch {
    return imageSize(readFileSync(file));
  }
};

export class Image extends File {
  declare width?: number;
  declare height?: number;

  constructor(file: string, options: Options) {
    super(file, options);

    const dimensions = readDimensions(this.file);

    this.width = dimensions.width;
    this.height = dimensions.height;
  }
}
