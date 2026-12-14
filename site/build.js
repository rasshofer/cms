// Builds the documentation site with CMS itself (`--watch` to rebuild on
// changes). Set `BASE` when hosting it in a sub directory.
import { cpSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import cms, { watch } from 'cms';
import { react } from 'cms/react';

const root = import.meta.dirname;

// Copied as they are (after building, as CMS removes everything from the
// output directory it didn't produce itself)
const assets = ['css', 'fonts', 'images'].map((directory) =>
  resolve(root, directory),
);

const copyAssets = () =>
  assets.forEach((directory) =>
    cpSync(directory, resolve(root, 'dist', basename(directory)), {
      recursive: true,
      preserveTimestamps: true,
      filter: (source) => !basename(source).startsWith('.'),
    }),
  );

const config = {
  template: react(),
  base: process.env.BASE ?? '',
  types: resolve(root, 'cms-env.d.ts'),
  paths: {
    content: resolve(root, 'content'),
    templates: resolve(root, 'templates'),
    output: resolve(root, 'dist'),
  },
  extensions: {
    templates: ['tsx'],
    documents: ['txt'],
  },
  shortcodes: {
    // Content file examples live in files of their own, as their `-----`
    // would end the field they're shown in
    example: (attrs, page) => {
      const file = page.documents.find((item) =>
        item.identifier.endsWith(`/${attrs.example}`),
      );

      return file
        ? `\n\n\`\`\`md\n${readFileSync(file.file, 'utf8').trim()}\n\`\`\`\n\n`
        : '';
    },
    // Taken from the README, which is where versions are released
    changelog: (attrs) => {
      const readme = readFileSync(resolve(root, '..', attrs.changelog), 'utf8');
      const [, section = ''] = readme.split(/^## Changelog$/m);

      return section.split(/^## /m)[0].trim();
    },
    figure: (attrs, page) => {
      const image = page.images.find((item) =>
        item.identifier.endsWith(`/${attrs.figure}`),
      );

      if (!image) {
        return '';
      }

      // `width` allows showing high resolution images smaller
      const width = Number(attrs.width ?? image.width);
      const height = Math.round((image.height / image.width) * width);

      return `<figure><img src="${image.url}" width="${width}" height="${height}" alt="${attrs.alt ?? ''}"></figure>`;
    },
  },
};

if (process.argv.includes('--watch')) {
  watch(config, {
    include: assets,
    onBuild: (result, { duration }) => {
      copyAssets();
      console.log(
        `Built in ${Math.round(duration)} ms (${result.pages.written} pages written)`,
      );
    },
  });
} else {
  const result = await cms(config).render();
  copyAssets();
  console.log(`Built ${result.pages.written + result.pages.unchanged} pages`);
}
