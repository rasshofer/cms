Title: Content

-----

Description: Folders become pages, text files hold their fields.

-----

Text:

A site’s content lives in the `content` folder, and the folders inside it are the structure of your site: every folder that contains a content file becomes a page, nested as deeply as you like. The folder `content/1-blog/1-hello-world`, for example, becomes the page `/blog/hello-world`.

The content file inside a folder serves two purposes. Its fields are the page’s content, and its name picks the template: `post.md` is rendered with the `post` template, `page.md` with `page`. Folders without a content file are skipped, including everything inside them. The content file directly inside the `content` folder is your home page.

## Sorting pages and building menus

A number followed by a dash at the start of a folder name sets the page’s position among its siblings:

```plain
content/
├── 1-blog/
├── 2-about/
├── 3-contact/
└── imprint/
```

Numbered pages are marked as `visible`, pages without a number as `invisible`. Both are rendered and can be linked to, so the difference only matters where you make use of it, typically in menus: filtering a page’s `children` by `visible` returns exactly the numbered pages, in order. Numbers never show up in URLs (`1-blog` is published as `/blog`), so you can reorder pages without breaking any links.

## Content files

Content files are plain text files with one of the extensions listed in `extensions.content` (`md` by default). They consist of fields, each starting with its name and a colon, and separated by a line of five dashes:

(example: hello-world.txt)

Field names are converted to camelCase, so `Published At` becomes `publishedAt` in templates. Values are trimmed strings and used exactly as written: Markdown, dates, or numbers are only converted if your templates do so. Add as many fields as you need; pages using the same template don’t need to have the same fields.

Blank lines around values and dashes are ignored, so longer files can be spaced out for readability:

(example: hello-world-spaced.txt)

Save content files as UTF-8. Both the line of dashes and the colon can be changed via the `separators` options (see [Configuration](/configuration#separators-line)).
