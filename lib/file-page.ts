import { basename, dirname, extname, relative, sep } from 'node:path';
import { globSync } from 'glob';
import naturalSort from 'javascript-natural-sort';
import { camelCase } from 'lodash-es';
import {
  findContentFile,
  globOptions,
  parseContentFile,
  parseIndex,
  stripIndex,
} from './content.js';
import { File } from './file.js';
import { Image } from './image.js';
import { Page } from './page.js';
import { fileTypes, type Options } from './types.js';
import { VirtualPage } from './virtual-page.js';

const fileClasses = {
  images: Image,
  videos: File,
  sounds: File,
  documents: File,
};

export class FilePage extends Page {
  declare file: string;

  constructor(file: string, options: Options, parent?: Page) {
    super(file, options, parent);

    Object.assign(this, parseContentFile(this.file, options));

    this.index = parseIndex(basename(dirname(this.file)));
    this.identifier = relative(options.paths.content, dirname(this.file))
      .split(sep)
      .map(stripIndex)
      .join('/');
    this.template = basename(this.file, extname(this.file));

    this.setupGlobals(options);
    this.generateChildren(options);
    this.generateFiles(options);

    this.addVirtualPage = (props) => {
      const page = new VirtualPage(props, options, this);
      this.children.push(page);
      this.children.sort((a, b) => a.index - b.index);
      return page;
    };
  }

  generateChildren(options: Options): this {
    globSync('*/', { ...globOptions, cwd: dirname(this.file) })
      .sort(naturalSort)
      .forEach((directory) => {
        const file = findContentFile(directory, options);

        if (file) {
          this.children.push(new FilePage(file, options, this));
          this.hasChildren = true;
        }
      });

    return this;
  }

  generateFiles(options: Options): this {
    fileTypes.forEach((type) => {
      const FileClass = fileClasses[type];

      globSync(`*.+(${options.extensions[type].join('|')})`, {
        ...globOptions,
        cwd: dirname(this.file),
      })
        .sort(naturalSort)
        .forEach((file) => {
          const instance = new FileClass(file, options);

          this[type].push(instance);
          this.files.push(instance);

          this[camelCase(`has-${type}`)] = true;
          this.hasFiles = true;
        });
    });

    return this;
  }

  static generatePageFromDirectory(
    directory: string,
    options: Options,
  ): FilePage | undefined {
    const file = findContentFile(directory, options);

    return file ? new FilePage(file, options) : undefined;
  }
}
