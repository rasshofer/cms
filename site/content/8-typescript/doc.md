Title: TypeScript

-----

Description: Types generated from your actual content.

-----

Text:

CMS can generate types from your actual content files. This gives you autocompletion and type checking for page URLs, templates, and fields.

```shell
cms types
```

This writes `cms-env.d.ts` (or the file configured via the `types` option) based on your content. Make sure it’s included in your `tsconfig.json`, and exclude it from formatters like Prettier. Alternatively, set the `types` option to (re)generate the file during every build, which also includes virtual pages.

```ts
import cms, { type TemplatePage } from 'cms';

const site = cms();

const post = site.page('/blog/hello-world');
post.title; // string
post.publishedAt; // string, from »Published At: …« in the content file
post.images[0]?.caption; // string | undefined, from »Caption: …« in the image’s content file
post.subtitle; // Error: property does not exist in that content file
site.page('/blog/helo-world'); // Error: no such page

site.pages('/blog/$slug'); // all blog posts, typed as a union

// Any page using the »post« template (fields missing in some posts are optional)
const render = (page: TemplatePage<'post'>) => page.title;
```

Available types: `PageUrl` (all URLs), `TemplateName` (all templates), `PageAt<'/url'>`, `TemplatePage<'template'>`, `PagesMatching<'/pattern/$param'>`, and `MatchingUrl<'/pattern/$param'>`. Field values are typed as strings (or the actual value type for fields of virtual pages). Without generated types, everything falls back to the untyped `Page`.

The generated file reflects your content at the time of generation. To keep it up to date during development, set the `types` option and run `cms watch` (or use `watch()`), which regenerates the file whenever your content changes.
