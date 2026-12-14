# Page objects, files, and helpers

## Page (genesis, file-based, and virtual pages)

| Property                                           | Type                  | Notes                                                                                                                                      |
| -------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `file`                                             | `string \| undefined` | Absolute path of the content file (`undefined` for virtual pages)                                                                          |
| `template`                                         | `string`              | Content file base name, or the virtual page's `template`                                                                                   |
| `index`                                            | `number`              | Number prefix of the folder, `0` without prefix                                                                                            |
| `visible` / `invisible`                            | `boolean`             | `index > 0` / the opposite                                                                                                                 |
| `identifier`                                       | `string`              | Folder path below `paths.content` without prefixes, `''` for the genesis page                                                              |
| `url`                                              | `string`              | `base + '/' + permalink(identifier)` (`base + '/'` for the genesis page)                                                                   |
| `output`                                           | `string`              | `paths.output/<identifier>/index.<extensions.output>`                                                                                      |
| `parent`                                           | `Page \| undefined`   | `undefined` for the genesis page                                                                                                           |
| `genesis`                                          | `Page`                | Root page (the page itself for the genesis page)                                                                                           |
| `children` / `hasChildren`                         | `Page[]` / `boolean`  | Direct child pages, sorted by folder name (natural sort); once a virtual page is added, all children of that page are re-sorted by `index` |
| `files` / `hasFiles`                               | `File[]` / `boolean`  | All media files of the page                                                                                                                |
| `images` / `hasImages`                             | `Image[]` / `boolean` | Images (with `width` and `height`)                                                                                                         |
| `videos`, `sounds`, `documents` (+ `hasVideos`, …) | `File[]` / `boolean`  | Other media types                                                                                                                          |
| any field                                          | `string`              | camelCased keys from the content file                                                                                                      |

Helpers (functions bound to the page; also available as template locals for the page being rendered):

- `basepath(url = '')`: prepends `base` unless `url` already starts with it.
- `has(key)`: `true` if the property is truthy (an empty field counts as missing).
- `get(key, defaultValue)`: the property if `has(key)`, otherwise `defaultValue`.
- `findPageByUrl(url = '/', context = genesis)`: depth-first search below `context` for the page whose `url` equals `base + permalink(url)`. Pass URLs without `base` (e.g. `'/blog'`). Returns `undefined` if nothing matches.
- `addVirtualPage({ identifier, template, index?, ...fields })`: creates a child page that is not backed by a folder, re-sorts `children` by `index`, and returns it (so virtual pages can be nested). Fields are used as they are (no camelCasing). Call it before `render()`, and only in a build script: virtual pages exist only in the build that added them.

## File and Image

| Property                        | Type     | Notes                                                                          |
| ------------------------------- | -------- | ------------------------------------------------------------------------------ |
| `file`                          | `string` | Absolute source path                                                           |
| `index`, `visible`, `invisible` |          | Same rules as pages, based on the file name prefix                             |
| `identifier`                    | `string` | Path below `paths.content` without prefixes, e.g. `blog/hello-world/cover.jpg` |
| `url`                           | `string` | `base + '/' + identifier` (`permalink` is not applied)                         |
| `output`                        | `string` | `paths.output/<identifier>`                                                    |
| `width`, `height`               | `number` | Images only                                                                    |
| any field                       | `string` | From `<file>.<content extension>` (e.g. `cover.jpg.md`)                        |

Files and images have no `has`/`get` helpers; read fields directly (`image.caption || ''`).

## Template locals

For every page, the template receives a deep merge of the page, `globals`, and `addons` (in this order, later ones win), plus `shortcodes(input, context = page)`. Locals are a copy, so mutating them does not affect other pages. Related pages (`children`, `parent`, `genesis`, results of `findPageByUrl`) are the real page objects and should be treated as read-only.

## Shortcodes

Handlers are `(attrs, page) => string`. For `(youtube: jNQXAC9IVRw width: 560 height: 315)` the handler named `youtube` receives `{ youtube: 'jNQXAC9IVRw', width: '560', height: '315' }` (all strings). A value runs until the next `key:` (spaces are kept), so values cannot contain `)` or `word:` (e.g. URLs). Names and keys may contain letters, digits, `_`, and `-`; names must match the handler name exactly (case-sensitive). Shortcodes without a registered handler stay in the text unchanged. Handlers are separate per `cms()` instance.
