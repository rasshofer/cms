// Type tests for the generated types in `cms-env.d.ts` (checked by `tsc`,
// not executed)
import { expectTypeOf } from 'vitest';
import type cms from 'cms';
import type { PageAt, PageUrl, TemplateName, TemplatePage } from 'cms';
import type { TemplateProps } from '../../react.js';

declare const site: ReturnType<typeof cms>;

// URLs and templates

expectTypeOf<PageUrl>().toEqualTypeOf<
  '/' | '/a' | '/b' | '/b/a' | '/c' | '/d'
>();
expectTypeOf<TemplateName>().toEqualTypeOf<'home' | 'page'>();

// @ts-expect-error unknown URL
site.page('/does-not-exist');

// @ts-expect-error unknown URL
export type UnknownUrl = PageAt<'/does-not-exist'>;

// @ts-expect-error unknown template
export type UnknownTemplate = TemplatePage<'does-not-exist'>;

// Fields

const home = site.page('/');

expectTypeOf(home.template).toEqualTypeOf<'home'>();
expectTypeOf(home.title).toEqualTypeOf<string>();
expectTypeOf(home.someWeirdFieldName).toEqualTypeOf<string>();
expectTypeOf(home.url).toEqualTypeOf<string>();

// @ts-expect-error unknown field
void home.subtitle;

// Relations

expectTypeOf(home.parent).toEqualTypeOf<undefined>();
expectTypeOf(home.children).toEqualTypeOf<
  PageAt<'/a' | '/b' | '/c' | '/d'>[]
>();
expectTypeOf(site.page('/b/a').parent).toEqualTypeOf<PageAt<'/b'>>();
expectTypeOf(site.page('/b/a').genesis).toEqualTypeOf<PageAt<'/'>>();
expectTypeOf(site.page('/a').children).toEqualTypeOf<never[]>();

// Media

const [image] = site.page('/a').images;

expectTypeOf(image.title).toEqualTypeOf<string | undefined>();
expectTypeOf(image.width).toEqualTypeOf<number | undefined>();
expectTypeOf(image.url).toEqualTypeOf<string>();

// @ts-expect-error unknown media field
void image.caption;

// Patterns

expectTypeOf(site.pages('/b/$slug')).toEqualTypeOf<PageAt<'/b/a'>[]>();
expectTypeOf(site.pages('/$section')).toEqualTypeOf<
  PageAt<'/a' | '/b' | '/c' | '/d'>[]
>();
expectTypeOf(site.pages('/nothing/$slug')).toEqualTypeOf<never[]>();

// Templates

const page = {} as TemplatePage<'page'>;

expectTypeOf(page.template).toEqualTypeOf<'page'>();
expectTypeOf(page.title).toEqualTypeOf<string>();
expectTypeOf(page.text).toEqualTypeOf<string>();

// React templates

expectTypeOf<TemplateProps<'home'>['page']>().toEqualTypeOf<
  TemplatePage<'home'>
>();
expectTypeOf<TemplateProps['page']>().toEqualTypeOf<
  TemplatePage<'home'> | TemplatePage<'page'>
>();

declare const props: TemplateProps<'home'>;
expectTypeOf(props.page.title).toEqualTypeOf<string>();

// @ts-expect-error unknown field
void props.page.doesNotExist;

// @ts-expect-error unknown template
export type UnknownTemplateProps = TemplateProps<'does-not-exist'>;
