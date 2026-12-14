Title: API

-----

Description: Use CMS from your own build scripts.

-----

Text:

## `cms(…).render()`

> Renders the page(s) based on your configuration

Builds are incremental by default (see the [`incremental`](/configuration#incremental) option): pages are only written if their output changed, files are only copied if they changed, and anything within the output directory that is not part of the build anymore gets removed.

Returns: `Promise` that resolves with a summary of the build

```js
{
  pages: { written: 1, unchanged: 41 },
  files: { copied: 0, unchanged: 128 },
  removed: 0
}
```

## `cms(…).get()`

> Returns the genesis page based on your configuration for further processing (e.g. headless use)

Returns: `Page` (or `undefined` in case there is no genesis page)

## `cms(…).config()`

> Returns the merged configuration (= defaults + your custom configuration)

Returns: `Object`

## `cms(…).page(url)`

> Returns the page with the URL `url` (e.g. `/blog/hello-world`, without `base`), fully typed if you generate types (see [TypeScript](/typescript))

Returns: `Page` (throws in case there is no matching page)

## `cms(…).pages(pattern)`

> Returns all pages whose URL matches `pattern`, where segments starting with `$` match any single segment (e.g. `/blog/$slug` for all direct child pages of `/blog`)

Returns: `Page[]`

## `cms(…).types()`

> Returns TypeScript declarations for all current pages (including virtual pages added so far), see [TypeScript](/typescript)

Returns: `String`

## `watch(config, options)`

> Builds once and then again whenever content, templates, or additional `include`d paths change, until `close()` is called. Builds are incremental, so rebuilds only take as long as parsing the content.

```js
import { watch } from 'cms';

const watcher = watch(config, {
  // Runs before every build, e.g. to add virtual pages
  setup: (site) => {
    site.page('/blog').addVirtualPage({ … });
  },
  onBuild: (result, { duration, changes }) => {
    console.log(`Built in ${duration} ms`, result);
  },
  // Default: `console.error` (watching continues after errors)
  onError: (error) => console.error(error),
  // Additional files or directories to watch
  include: ['data'],
});

// Later on
await watcher.close();
```

`config` may also be a function returning the configuration, which is then evaluated again before every build.

Returns: `Object` with a `close` method
