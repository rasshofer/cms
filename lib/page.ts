import { resolve } from 'node:path';
import { camelCase } from 'lodash-es';
import type { File } from './file.js';
import type { Image } from './image.js';
import { Item } from './item.js';
import {
  fileTypes,
  type Options,
  type VirtualPageProperties,
} from './types.js';

export class Page extends Item {
  declare template: string;
  declare parent?: Page;
  declare genesis: Page;
  declare children: Page[];
  declare hasChildren: boolean;
  declare files: File[];
  declare hasFiles: boolean;
  declare images: Image[];
  declare hasImages: boolean;
  declare videos: File[];
  declare hasVideos: boolean;
  declare sounds: File[];
  declare hasSounds: boolean;
  declare documents: File[];
  declare hasDocuments: boolean;

  // Helpers are instance properties (instead of prototype methods) so they
  // survive being merged into the template locals
  declare basepath: (url?: string) => string;
  declare has: (key: string) => boolean;
  declare get: (key: string, defaultValue?: unknown) => unknown;
  declare findPageByUrl: (url?: string, context?: Page) => Page | undefined;
  declare addVirtualPage: (properties: VirtualPageProperties) => Page;

  constructor(file: string | undefined, options: Options, parent?: Page) {
    super(file);
    this.parent = parent;
    this.setupHelpers(options);
  }

  setupGlobals(options: Options): void {
    this.visible = this.index > 0;
    this.invisible = !this.visible;
    this.url = `${options.base}/${
      this.identifier.length ? options.permalink(this.identifier) : ''
    }`;
    this.output = resolve(
      options.paths.output,
      this.identifier,
      `index.${options.extensions.output}`,
    );

    this.children = [];
    this.hasChildren = false;

    this.files = [];
    this.hasFiles = false;

    fileTypes.forEach((type) => {
      this[type] = [];
      this[camelCase(`has-${type}`)] = false;
    });

    this.genesis = this.parent?.genesis ?? this;
  }

  setupHelpers(options: Options): void {
    this.basepath = (url = '') => {
      if (url.startsWith(options.base)) {
        return url;
      }
      return `${options.base}${url}`;
    };

    this.has = (key) => !!this[key];

    this.get = (key, defaultValue) =>
      this.has(key) ? this[key] : defaultValue;

    this.findPageByUrl = (url = '/', context = this.genesis) => {
      const converted = `${options.base}${
        url.length ? options.permalink(url) : ''
      }`;
      const finder = (page: Page): Page | undefined => {
        if (page.url === converted) {
          return page;
        }
        let match: Page | undefined;
        page.children.forEach((child) => {
          match = finder(child) ?? match;
        });
        return match;
      };
      return finder(context);
    };
  }
}
