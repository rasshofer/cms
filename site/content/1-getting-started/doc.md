Title: Getting started

-----

Description: Install CMS and build your first site in a minute.

-----

Text:

CMS requires Node.js 22 or newer and is published as an ES module (including TypeScript type definitions).

## Installation

```shell
npm install --save-dev cms
```

## Your first site

A site consists of a `content` folder (your pages) and a `templates` folder (how they look):

```plain
my-site/
├── content/
│   ├── home.md
│   └── 1-about/
│       └── page.md
└── templates/
    ├── home.tpl
    └── page.tpl
```

Every folder is a page, and the text file inside it holds the page’s fields. Its name decides the template: `home.md` is rendered with `home.tpl`, `page.md` with `page.tpl`.

(example: about.txt)

Templates use [Lodash’s template syntax](https://lodash.com/docs#template) by default, with all fields of the page available as variables. You can use any other template engine, or [React](/react).

```ejs
<h1><%- title %></h1>
<p><%- text %></p>
```

## Building

Run the CLI in your project’s root folder:

```shell
npx cms
```

This writes your site to the `output` folder: `output/index.html` for the home page and `output/about/index.html` for `/about`. During development, `npx cms watch` rebuilds your site whenever something changes.

You can also use CMS from your own build scripts:

```js
import { resolve } from 'node:path';
import cms from 'cms';

await cms({
  paths: {
    output: resolve(import.meta.dirname, 'build'),
  },
}).render();
```

(In CommonJS, use `const cms = require('cms').default;`.)

## Next steps

- Learn how [content](/content) and [media](/media) are structured.
- See what’s available in [templates](/templates), or write them as [React components](/react).
- Get [types for your content](/typescript).
- Browse all [configuration options](/configuration).
