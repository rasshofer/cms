import type { ShortcodeCallbackAttributes } from 'shortcodes';
import type { Page } from './page.js';

export const fileTypes = ['images', 'videos', 'sounds', 'documents'] as const;

export type FileType = (typeof fileTypes)[number];

export type ShortcodeHandler = (
  attrs: ShortcodeCallbackAttributes,
  page: Page,
) => string;

export type Options = {
  template: (file: string, data: Record<string, unknown>) => Promise<string>;
  permalink: (permalink: string) => string;
  base: string;
  incremental: boolean;
  types: string | undefined;
  paths: {
    content: string;
    templates: string;
    output: string;
  };
  separators: {
    line: string;
    values: string;
  };
  extensions: Record<FileType | 'content' | 'templates', string[]> & {
    output: string;
  };
  globals: Record<string, unknown>;
  addons: Record<string, unknown>;
  shortcodes: Record<string, ShortcodeHandler>;
};

export type PartialOptions = Partial<
  Omit<Options, 'paths' | 'separators' | 'extensions'>
> & {
  paths?: Partial<Options['paths']>;
  separators?: Partial<Options['separators']>;
  extensions?: Partial<Options['extensions']>;
};

export type VirtualPageProperties = {
  identifier: string;
  template: string;
  index?: number;
  [key: string]: unknown;
};
