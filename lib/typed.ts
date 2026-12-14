import type { Register } from '../cms.js';
import type { File } from './file.js';
import type { Image } from './image.js';
import type { Page } from './page.js';

export type PageEntry = {
  template: string;
  fields: object;
  media: object;
  parent: string | undefined;
  children: string;
};

type Registered<K extends string> = Register extends {
  [key in K]: infer Entries extends Record<string, PageEntry>;
}
  ? Entries
  : never;

type Pages = Registered<'pages'>;
type Templates = Registered<'templates'>;
type IsRegistered = [Pages] extends [never] ? false : true;

// Drops the index signature, so unknown fields are compile errors
type KnownKeys<T> = {
  [K in keyof T as string extends K ? never : K]: T[K];
};

type TypedPage<Entry extends PageEntry> = Omit<
  KnownKeys<Page>,
  | 'template'
  | 'parent'
  | 'genesis'
  | 'children'
  | 'files'
  | 'images'
  | 'videos'
  | 'sounds'
  | 'documents'
> &
  Entry['fields'] & {
    template: Entry['template'];
    parent: Entry['parent'] extends string
      ? LookupPage<Entry['parent']>
      : undefined;
    genesis: LookupPage<'/'>;
    children: LookupPage<Entry['children']>[];
    files: (KnownKeys<File> & Entry['media'])[];
    images: (KnownKeys<Image> & Entry['media'])[];
    videos: (KnownKeys<File> & Entry['media'])[];
    sounds: (KnownKeys<File> & Entry['media'])[];
    documents: (KnownKeys<File> & Entry['media'])[];
  };

/** URL of a page as used by `page()`, e.g. `/blog/hello-world` */
export type PageUrl = IsRegistered extends true ? keyof Pages & string : string;

/** Name of a template */
export type TemplateName = IsRegistered extends true
  ? keyof Templates & string
  : string;

type LookupPage<Url extends string> = IsRegistered extends true
  ? Url extends keyof Pages
    ? TypedPage<Pages[Url]>
    : never
  : Page;

/** Page at the given URL */
export type PageAt<Url extends PageUrl> = LookupPage<Url>;

/** Any page using the given template */
export type TemplatePage<Name extends TemplateName> = IsRegistered extends true
  ? Name extends keyof Templates
    ? TypedPage<Templates[Name]>
    : never
  : Page;

type SegmentMatches<
  Pattern extends string,
  Segment extends string,
> = Pattern extends `$${string}`
  ? Segment extends ''
    ? false
    : true
  : Pattern extends Segment
    ? true
    : false;

type Matches<
  Pattern extends string,
  Url extends string,
> = Pattern extends `${infer PatternHead}/${infer PatternTail}`
  ? Url extends `${infer UrlHead}/${infer UrlTail}`
    ? SegmentMatches<PatternHead, UrlHead> extends true
      ? Matches<PatternTail, UrlTail>
      : false
    : false
  : Url extends `${string}/${string}`
    ? false
    : SegmentMatches<Pattern, Url>;

/** URLs matching a pattern with `$` placeholders, e.g. `/blog/$slug` */
export type MatchingUrl<Pattern extends string> = IsRegistered extends true
  ? {
      [Url in keyof Pages & string]: Matches<Pattern, Url> extends true
        ? Url
        : never;
    }[keyof Pages & string]
  : string;

/** Pages matching a pattern with `$` placeholders, e.g. `/blog/$slug` */
export type PagesMatching<Pattern extends string> = LookupPage<
  MatchingUrl<Pattern>
>;
