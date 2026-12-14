---
name: cms
description: Build and maintain static websites with the file-based CMS npm package (github.com/rasshofer/cms). Use when a project depends on CMS, has a `cms.js` config, or a `content/` directory of numbered folders with `.md` files separated by `-----` lines, or when asked to add pages, media, templates, shortcodes, virtual pages, or to configure, render, or debug a CMS build.
license: MIT
---

# CMS

CMS turns a directory tree of plain text files into a static website. Folders become pages, the text file inside a folder holds the page's fields and its name picks the template, and media files next to it are attached to the page. There is no database and no front matter: everything is derived from file and folder names.

Requires Node.js 22+. The package is an ES module with TypeScript types (`import cms from 'cms'`; CommonJS: `require('cms').default`).

## How a site is structured

```
project/
├── cms.js                     # optional config, only read by the CLI
├── content/
│   ├── home.md                # genesis page → /, template "home"
│   ├── 1-blog/                # visible page → /blog
│   │   ├── blog.md            #   template "blog"
│   │   └── 1-hello-world/     #   visible child → /blog/hello-world
│   │       ├── post.md        #     template "post"
│   │       ├── 1-cover.jpg    #     image → /blog/hello-world/cover.jpg
│   │       └── 1-cover.jpg.md #     fields for that image
│   └── imprint/               # invisible page → /imprint
│       └── page.md
├── templates/
│   ├── home.tpl  blog.tpl  post.tpl  page.tpl
└── output/                    # generated, do not edit
```

Rules the code applies (do not guess beyond these):

- **Genesis page**: the content file directly inside `paths.content`. It has no prefix, so it is `invisible` with `index` 0. Without it, `render()` rejects with `Missing genesis page.`
- **Pages**: every sub folder that contains a content file (extension in `extensions.content`, default `md`) is a child page. If a folder has several content files, the first in natural sort order wins. Folders without one are skipped (including their sub folders).
- **Template**: the content file's base name (`post.md` → `templates/post.tpl`, extension from `extensions.templates`). A missing template rejects with `Missing template: post`.
- **Number prefixes** (`1-`, `20-`): set `index` (used for sorting) and make a page `visible` (`index > 0`); folders without a prefix are `invisible` (still rendered, just meant to be left out of menus). Prefixes are stripped from URLs and output paths, so `1-blog` and `blog` would collide.
- **URL**: `base + '/' + permalink(identifier)`, where `identifier` is the folder path without prefixes (`blog/hello-world`). `url` already contains `base`. Output goes to `paths.output/<identifier>/index.html`.
- **Media**: files in a page folder whose extension is listed in `extensions.images|videos|sounds|documents` are attached to that page and copied next to its `index.html`. Prefixes are stripped from file names too: `1-photo.jpg` and `2-photo.jpg` in the same folder both end up as `photo.jpg` and overwrite each other. Give files unique names after the prefix.
- **Media fields**: `<file>.<content extension>` (e.g. `1-cover.jpg.md`) adds fields to that file object, using the same format and camelCasing as pages (`Caption: …` → `image.caption`). Such files are never treated as page content.

## Content file format

<!-- prettier-ignore -->
```md
Title: Hello world
-----
Text: First paragraph.

Second paragraph with a (highlight: shortcode) in it.
-----
Published At: 2026-01-31
```

- Blocks are separated by `separators.line` (default five dashes `-----`); each block is `Key: value`, split at the first `separators.values` (default `:`). A value spans everything up to the next separator line, including line breaks.
- Keys are converted to camelCase (`Published At` → `publishedAt`); values are trimmed strings. Nothing is converted: no Markdown, no paragraphs, no dates or numbers. Line breaks end up in the HTML as they are, so convert text in templates (e.g. a `markdown` addon, see [references/configuration.md](references/configuration.md)).
- Never run formatters such as Prettier over content files. They rewrite `-----` to `---`, which silently merges all fields into the first one. Add the content directory to `.prettierignore`.

## Templates

The default engine is Lodash's `template`: `<%- value %>` outputs HTML-escaped, `<%= value %>` outputs raw (unescaped), `<% code %>` runs JavaScript. Use `<%- %>` for anything that should not contain HTML, `<%= %>` for trusted HTML such as `shortcodes(text)`. Every page is rendered with these locals:

- all page properties (`title`, `text`, …, `url`, `children`, `parent`, `genesis`, `images`, `files`, `visible`, …)
- everything from `globals` and `addons`
- helpers: `basepath(url)`, `has(key)`, `get(key, fallback)`, `findPageByUrl(url, context?)`, and `shortcodes(input, context?)`

`has`, `get`, `basepath`, and `findPageByUrl` also exist on every page object (e.g. `child.get('publishedAt', '')`), but not on files and images. `shortcodes` only exists as a template local.

Shortcodes are only expanded where a template calls `shortcodes(...)`:

```ejs
<nav>
  <a href="<%- genesis.url %>"><%- genesis.title %></a>
  <% genesis.children.filter((page) => page.visible).forEach((page) => { %>
    <a href="<%- page.url %>"<%= page.url === url ? ' aria-current="page"' : '' %>><%- page.title %></a>
  <% }) %>
</nav>
<h1><%- title %></h1>
<%= shortcodes(text) %>
<% images.forEach((image) => { %>
  <figure>
    <img src="<%- image.url %>" width="<%- image.width %>" height="<%- image.height %>" alt="<%- image.caption || '' %>">
    <% if (image.caption) { %><figcaption><%- image.caption %></figcaption><% } %>
  </figure>
<% }) %>
```

Page and file `url`s already contain `base`; only use `basepath()` for hand-written paths such as `basepath('/css/style.css')` (it never adds `base` twice).

Use another engine by setting `template: (file, data) => Promise<string>` (and `extensions.templates`). `data[templateContext]` (`import { templateContext } from 'cms'`) holds `{ page, site, shortcodes }` with the actual page object, for engines that need more than the merged locals. See [references/api.md](references/api.md) for the full page object and helper semantics.

### React templates

With `template: react()` from `cms/react` (needs `react`, `react-dom`, and `esbuild` installed) and `extensions.templates: ['tsx']`, each template's default export is a component rendered to static HTML:

```tsx
import { Shortcodes, type TemplateProps } from 'cms/react';

export default function Post({ page }: TemplateProps<'post'>) {
  return (
    <>
      <h1>{page.title}</h1>
      <Shortcodes text={page.text} />
    </>
  );
}
```

- Props are `page` (typed via generated types, see below), `site` (`page()`, `pages()`, `get()`, `config()`), and `shortcodes(input, context?)`. `globals` and `addons` are not props: import modules directly or read `site.config().globals`.
- React escapes text. Output fields containing shortcodes via `<Shortcodes text={page.text} />`, which renders no element of its own (wrap it yourself; `context` sets another page for the handlers). The field itself is output as it is (like `<%= %>`), so only use it for content fields. `Html` is deprecated; don't use it in new templates.
- Templates and their imports are bundled with esbuild and recompiled when any of those files change. Keep shared components in a sub folder of the templates directory (e.g. `templates/components/`): top-level files are matched as templates by name, and only the templates directory is watched by `cms watch`.
- A template rendering `<html>` gets `<!doctype html>` prepended. React adds image preload `<link>`s (into `<head>`, or at the start of fragments) unless images use `loading="lazy"`.
- In `tsconfig.json`, use `"module": "preserve"` and `"jsx": "react-jsx"`; template imports don't need file extensions.

## Building

- **CLI**: run CMS (or `npx cms`) in the project root. It loads `./cms.js` if present, renders, prints a summary (`✔ Done. 1 page written (4 unchanged), …`), and exits with code 0, or prints the error and exits with code 1. `cms.js` may use `export default {...}` (add `"type": "module"` to `package.json`, otherwise Node warns about reparsing it on every build) or `module.exports = {...}`. Other file names are not supported.
- **Watch mode**: `cms watch` rebuilds on every change of content, templates, or `cms.js` (incremental, so usually a few milliseconds). In scripts, use `watch(config, { setup, onBuild, onError, include })`; `setup(site)` runs before every build and is the place to add virtual pages. Prefer a running watcher over repeated manual builds during development.
- **Programmatic**: the API never reads `cms.js`; pass the configuration yourself (e.g. `import config from './cms.js'`).

  ```js
  import cms from 'cms';
  import config from './cms.js';

  const site = cms(config);
  const result = await site.render();
  // Counts: { pages: { written: 1, unchanged: 5 }, files: { copied: 0, unchanged: 3 }, removed: 0 }
  ```

- `site.get()` returns the parsed genesis page (or `undefined`) for inspection or headless use; `site.config()` returns the merged configuration.
- `site.page('/blog/hello-world')` returns one page by URL (without `base`; throws if missing), `site.pages('/blog/$slug')` returns all pages matching a pattern (`$…` matches any single segment).
- Builds are incremental by default: every page is rendered, but only changed output is written, only changed media is copied, and everything else in `paths.output` is deleted. Consequences:
  - Anything placed manually into the output directory is removed on the next build, so put static assets elsewhere (or copy them after building).
  - **Virtual pages only exist in the build that added them.** Once a project uses virtual pages, always build through its script; running the `cms` CLI afterwards deletes their output.
  - `incremental: false` wipes the output directory first.

All options with defaults: [references/configuration.md](references/configuration.md).

## TypeScript

`cms types` (or the `types: 'cms-env.d.ts'` option, which also covers virtual pages) generates declarations from the actual content. With that file included in `tsconfig.json`:

```ts
import cms, { type PageAt, type TemplatePage } from 'cms';

const site = cms(config);
site.page('/blog/hello-world').publishedAt; // string; unknown URLs and fields are compile errors
site.pages('/blog/$slug'); // PageAt<'/blog/a' | '/blog/b' | …>[]
type Post = TemplatePage<'post'>; // fields missing in some posts are optional
```

- Regenerate the file after adding, removing, or renaming pages or fields (or keep `cms watch` running with the `types` option); type errors about missing URLs or fields after content changes usually just mean the file is stale.
- Never edit the generated file; exclude it from Prettier.
- Field values are `string` for content files; virtual page fields keep their JavaScript types.

## Common tasks

- **Add a page**: create a folder (prefix it with a number if it belongs in menus) containing `<template>.md`, and make sure `templates/<template>.<ext>` exists.
- **Reorder pages**: change the number prefixes; URLs do not change.
- **Hide a page from menus but keep it reachable**: remove the prefix.
- **Add fields**: add another `-----` block; access it as the camelCased key in templates, preferably via `get('key', fallback)` because fields are optional.
- **Pages from other sources (APIs, databases)**: add virtual pages in a build script before rendering:

  ```js
  const site = cms(config);
  const blog = site.get().findPageByUrl('/blog');
  blog.addVirtualPage({
    identifier: 'blog/from-api',
    template: 'post',
    index: 3,
    title: 'From an API',
    publishedAt: '2026-03-01',
  });
  await site.render();
  ```

  `identifier` (full path, no prefixes) and `template` are required; `index` defaults to `0`. All other properties become page fields as they are (no camelCasing), so use the camelCased names templates expect. Adding a virtual page re-sorts all children of that page by `index`.

- **Custom shortcodes**: add handlers to the `shortcodes` option. They receive the attributes (all strings) and the current page, and must return a string:

  ```js
  export default {
    shortcodes: {
      photo: (attrs, page) => {
        const image = page.images.find((item) =>
          item.identifier.endsWith(`/${attrs.photo}`),
        );
        return image
          ? `<img src="${image.url}" alt="${image.caption ?? ''}">`
          : '';
      },
    },
  };
  ```

  Syntax in content: `(name: value key: value)`. A value runs until the next `key:` and may contain spaces: `(highlight: very important color: red)` → `{ highlight: 'very important', color: 'red' }`. Values cannot contain `)` or `word:`, so pass IDs or names instead of URLs (`https://…` would become a `https` attribute). Unknown shortcodes are left untouched, and names are case-sensitive.

## Debugging checklist

1. Field missing or containing other fields' text → check the `-----` separators (exactly as configured, not reformatted).
2. Page missing → its folder has no content file with a configured extension, or a parent folder has none.
3. `Missing template: x` → add `templates/x.<ext>` or rename the content file.
4. Wrong order or menu visibility → number prefixes (`index`, `visible`).
5. Files overwriting each other or pages colliding → names that are identical after stripping prefixes.
6. Virtual pages disappeared → the site was built with the CLI instead of the build script.
7. Inspect the parsed tree with `cms(config).get()` instead of guessing.
