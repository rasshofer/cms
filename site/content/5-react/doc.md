Title: React templates

-----

Description: Write templates as typed React components.

-----

Text:

`cms/react` renders templates written as React components (`.tsx` or `.jsx`) to static HTML. Install the optional peer dependencies first:

```shell
pnpm add react react-dom esbuild
pnpm add -D @types/react
```

```js
// cms.js
import { react } from 'cms/react';

export default {
  template: react(),
  types: 'cms-env.d.ts',
  extensions: {
    templates: ['tsx'],
  },
};
```

Each template’s default export is a component receiving the page being rendered, the site (`site.page()`, `site.pages()`, `site.config()`, …), and a `shortcodes()` function:

```tsx
// templates/post.tsx
import { Shortcodes, type TemplateProps } from 'cms/react';
import { Layout } from './components/layout';

export default function Post({ page, site }: TemplateProps<'post'>) {
  return (
    <Layout title={page.title} site={site}>
      <h1>{page.title}</h1>
      <time>{page.publishedAt}</time>
      <Shortcodes text={page.text} />
    </Layout>
  );
}
```

- Templates are compiled with [esbuild](https://esbuild.github.io/) including everything they import (e.g. shared components), and are compiled again whenever one of those files changes (e.g. during `cms watch`). Packages are imported from your project’s `node_modules`.
- With generated types (see [TypeScript](/typescript)), `TemplateProps<'post'>` types `page` according to all pages using the `post` template. Use `"module": "preserve"` (or `"moduleResolution": "bundler"`) and `"jsx": "react-jsx"` in your `tsconfig.json`.
- React escapes all text. `<Shortcodes text={page.text} />` outputs a field with its shortcodes expanded, without any element around it (wrap it yourself, e.g. in a `<section>`). Pass `context` to use another page for the shortcode handlers. The field itself is output as it is, just like with other template engines. To convert Markdown, expand shortcodes with the `shortcodes()` prop and render the result with your Markdown library’s React component.
- Templates rendering an `<html>` element get a doctype (`react({ doctype: … })` to change it); others are output as they are.
- Output is static HTML without any client-side JavaScript. Note that React adds `<link rel="preload" as="image">` for images (into `<head>` for whole documents), unless they use `loading="lazy"`.
