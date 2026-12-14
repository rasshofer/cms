import type { ShortcodeCallbackAttributes } from 'shortcodes';
import type { Cms } from '../cms.js';
import type { Page } from './page.js';

export const fileTypes = ['images', 'videos', 'sounds', 'documents'] as const;

export type FileType = (typeof fileTypes)[number];

export type ShortcodeHandler = (
  attrs: ShortcodeCallbackAttributes,
  page: Page,
) => string;

/**
 * Key of the template context within the data passed to template functions
 * (a symbol, so template engines ignore it)
 */
export const templateContext: unique symbol = Symbol.for('cms.templateContext');

/** Passed to template functions in addition to the merged data */
export type TemplateContext = {
  /** The page being rendered (not a copy) */
  page: Page;
  site: Cms;
  /** Expands shortcodes, using `page` (or the given page) as context */
  shortcodes: (input: string, context?: Page) => string;
};

export type Options = {
  // Only two parameters, as engines like consolidate treat a third one as
  // callback
  template: (
    file: string,
    data: Record<string, unknown> & {
      [templateContext]?: TemplateContext;
    },
  ) => Promise<string>;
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
