import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { template } from 'lodash-es';
import type { Options } from './types.js';

export const defaults: Options = {
  template: (file, data) =>
    Promise.resolve(template(readFileSync(file, 'utf8'))(data)),
  permalink: (permalink) => `${permalink}`,
  base: '',
  incremental: true,
  types: undefined,
  paths: {
    content: resolve(process.cwd(), 'content'),
    templates: resolve(process.cwd(), 'templates'),
    output: resolve(process.cwd(), 'output'),
  },
  separators: {
    line: '-----',
    values: ':',
  },
  extensions: {
    content: ['md'],
    templates: ['tpl'],
    images: ['jpg', 'jpeg', 'gif', 'png', 'webp'],
    videos: ['mpg', 'mpeg', 'mp4', 'mov', 'avi', 'flv', 'ogv', 'webm'],
    sounds: ['mp3', 'wav', 'm4a', 'ogg', 'oga'],
    documents: ['pdf', 'doc', 'xls', 'ppt', 'docx', 'xlsx', 'pptx'],
    output: 'html',
  },
  globals: {},
  addons: {},
  shortcodes: {},
};
