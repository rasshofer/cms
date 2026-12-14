# Configuration

Pass options to `cms(options)` or export them from `cms.js` in the directory where the CLI runs. Options are deep-merged with the defaults; arrays replace the default arrays entirely.

| Option                 | Default                                                      | Description                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `template`             | Lodash `template`, see below                                 | `(file, data) => Promise<string>`: compiles the template at `file` with the locals `data` (`data[templateContext]` holds `{ page, site, shortcodes }`) |
| `permalink`            | `(permalink) => permalink`                                   | Decorates page URLs (not file URLs), e.g. `(p) => \`${p}/index.html\`` for hosts without pretty URLs                                                   |
| `base`                 | `''`                                                         | Prefix for all URLs, e.g. `/docs` when the site lives in a sub directory                                                                               |
| `incremental`          | `true`                                                       | Only write changed pages, only copy changed files, delete stale output. `false` deletes `paths.output` before every build                              |
| `types`                | `undefined`                                                  | Path of a TypeScript declaration file to (re)write after every build (only if changed), e.g. `'cms-env.d.ts'`                                          |
| `paths.content`        | `<cwd>/content`                                              | Content directory                                                                                                                                      |
| `paths.templates`      | `<cwd>/templates`                                            | Template directory                                                                                                                                     |
| `paths.output`         | `<cwd>/output`                                               | Build directory. **Everything in it that is not produced by the build is deleted**                                                                     |
| `separators.line`      | `'-----'`                                                    | Separates fields in content files                                                                                                                      |
| `separators.values`    | `':'`                                                        | Separates a field's key from its value                                                                                                                 |
| `extensions.content`   | `['md']`                                                     | Content file extensions                                                                                                                                |
| `extensions.templates` | `['tpl']`                                                    | Template extensions (adjust when using another engine, e.g. `['ejs']`)                                                                                 |
| `extensions.images`    | `['jpg', 'jpeg', 'gif', 'png', 'webp']`                      | Image extensions (`width`/`height` are read)                                                                                                           |
| `extensions.videos`    | `['mpg', 'mpeg', 'mp4', 'mov', 'avi', 'flv', 'ogv', 'webm']` | Video extensions                                                                                                                                       |
| `extensions.sounds`    | `['mp3', 'wav', 'm4a', 'ogg', 'oga']`                        | Audio extensions                                                                                                                                       |
| `extensions.documents` | `['pdf', 'doc', 'xls', 'ppt', 'docx', 'xlsx', 'pptx']`       | Document extensions                                                                                                                                    |
| `extensions.output`    | `'html'`                                                     | Extension of generated pages                                                                                                                           |
| `globals`              | `{}`                                                         | Data merged into every page's template locals                                                                                                          |
| `addons`               | `{}`                                                         | Functions merged into every page's template locals (e.g. `markdown: (input) => marked(input)`)                                                         |
| `shortcodes`           | `{}`                                                         | Shortcode handlers `(attrs, page) => string`                                                                                                           |

Default `template` implementation:

```js
import { readFileSync } from 'node:fs';
import { template } from 'lodash-es';

(file, data) => Promise.resolve(template(readFileSync(file, 'utf8'))(data));
```

Example `cms.js` with a different engine (EJS) and Markdown support:

```js
import ejs from 'ejs';
import { marked } from 'marked';

export default {
  base: '/docs',
  template: (file, data) => ejs.renderFile(file, data),
  extensions: { templates: ['ejs'] },
  addons: { markdown: (input) => marked.parse(input ?? '') },
};
```

Extension matching is case-sensitive on every platform (`photo.JPG` does not match `jpg`).
