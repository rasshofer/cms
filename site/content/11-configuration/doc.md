Title: Configuration

-----

Description: All options and their defaults.

-----

Text:

CMS uses a [sane configuration by default](https://github.com/rasshofer/cms/blob/master/lib/defaults.ts) that should cover most use cases. However, if you would like to adjust/extend the configuration, you can either create a file called `cms.js` within the root directory (where you’re running CMS in) which exports the configuration object (as `export default` or `module.exports`) or pass the configuration object into your CMS function call. In both cases, CMS expects to receive a proper JavaScript object containing some of the following properties.

## `template`

Function which is called using the parameters `file` (i.e. the path of the template) and `data` (i.e. locals) and which is supposed to return a Promise that resolves with the compiled template. This is the place where you would implement your preferred/custom template engine.

In addition, `data[templateContext]` (`import { templateContext } from 'cms'`) holds `{ page, site, shortcodes }`, i.e. the actual page being rendered (not a copy), the `cms` instance, and the shortcode function. It uses a symbol as key, so template engines ignore it.

```js
(file, data) => Promise.resolve(template(fs.readFileSync(file, 'utf8'))(data));
```

You may want to use [consolidate](https://www.npmjs.com/package/consolidate), a template engine consolidation library, or [React](/react).

Default: A Promise-ified version of [Lodash’s template function](https://lodash.com/docs#template)

## `permalink`

Callback function which is called using the parameters `permalink` (i.e. the plain page permalink) and which is supposed to decorate and return the permalink for a page. This may be useful in case you’re not able to rewrite URLs.

Default:

```js
(permalink) => `${permalink}`;
```

Example:

```js
(permalink) => `${permalink}/index.html`;
```

## `base`

Prefix that is prepended to all links (e.g. pages, files, …). This may be useful if you’re planning to run your static site within a sub directory.

Default: ∅

Example: `/wiki`

## `incremental`

Whether to build incrementally. All pages are still rendered on every build (as any page may depend on any other page, e.g. via navigations), but only pages whose output changed are written. Files are only copied if their size or modification time changed. Anything within the output directory that is not part of the build anymore (e.g. pages or files you removed) gets deleted, so the output always matches a full build.

Set to `false` to delete the entire output directory and build everything from scratch on every build.

Default: `true`

## `types`

Path of a file to write TypeScript declarations for all pages to after every build (see [TypeScript](/typescript)). The file is only written if the types changed.

Default: `undefined` (no types are written)

Example: `cms-env.d.ts`

## `paths.content`

Path to the directory containing all your content.

Default: `path.resolve(process.cwd(), 'content')`

## `paths.templates`

Path to the directory containing all your templates.

Default: `path.resolve(process.cwd(), 'templates')`

## `paths.output`

Path to the directory where CMS is supposed to save the static build to.

Default: `path.resolve(process.cwd(), 'output')`

## `separators.line`

Pattern that is used to separate lines/blocks within your content files.

Default: five hyphens (`'-'.repeat(5)`)

## `separators.values`

Pattern that is used to separate keys and values within your content files blocks.

Default: `:`

## `extensions.content`

Array of extensions your content files may use.

Default:

```js
['md'];
```

## `extensions.templates`

Array of extensions your template files may use. In case you’re using a custom template engine, you most certainly will need to set the appropriate extensions here.

Default:

```js
['tpl'];
```

## `extensions.images`

Array of extensions, your images within page content directories may use. These extensions are used to find matching images for each page (i.e. the `images` property).

Default:

```js
['jpg', 'jpeg', 'gif', 'png', 'webp'];
```

## `extensions.videos`

Array of extensions, your videos within page content directories may use. These extensions are used to find matching videos for each page (i.e. the `videos` property).

Default:

```js
['mpg', 'mpeg', 'mp4', 'mov', 'avi', 'flv', 'ogv', 'webm'];
```

## `extensions.sounds`

Array of extensions, your sounds within page content directories may use. These extensions are used to find matching sounds for each page (i.e. the `sounds` property).

Default:

```js
['mp3', 'wav', 'm4a', 'ogg', 'oga'];
```

## `extensions.documents`

Array of extensions, your documents within page content directories may use. These extensions are used to find matching documents for each page (i.e. the `documents` property).

Default:

```js
['pdf', 'doc', 'xls', 'ppt', 'docx', 'xlsx', 'pptx'];
```

## `extensions.output`

Extension of static output files.

Default: `html`

## `globals`

Object containing globals that will be passed into the `template` function next to the regular page data. This may be useful if you need to make data available to all pages. The object is deep-merged into the regular page data.

Default: `{}`

## `addons`

Object containing globals that will be passed into the `template` function next to the regular page data. This shall be used for all custom functions you would like to provide within your templates.

Default: `{}`

Example:

```js
const addons = {
  markdown: (input) => marked(input),
  reverse: (input) => input.split('').reverse().join(''),
};
```

## `shortcodes`

Object containing shortcode handlers that will be applied to page data. This shall be used to register any custom shortcode you would like to provide within your content.

Default: `{}`

Example:

```js
const shortcodes = {
  youtube: (attrs) => {
    return `<iframe src="https://www.youtube.com/embed/${attrs.youtube}"${attrs.width ? ` width="${attrs.width}"` : ''}${attrs.height ? ` height="${attrs.height}"` : ''}></iframe>`;
  },
};
```
