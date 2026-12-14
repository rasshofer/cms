import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import cms, { type PartialOptions } from '../cms.js';
import { createElement, type Context } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Html, react, Shortcodes } from '../react.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

let root: string;

const site = (templates: string, custom: PartialOptions = {}) =>
  cms({
    template: react(),
    paths: {
      content: resolve(__dirname, 'content'),
      templates,
      output: join(root, 'output'),
    },
    extensions: {
      templates: ['tsx'],
    },
    shortcodes: {
      highlight: (attrs) => `<mark>${attrs.highlight}</mark>`,
    },
    ...custom,
  });

const read = (path: string) => readFileSync(join(root, 'output', path), 'utf8');

// Changes a file and makes sure its modification time changes as well
const change = (file: string, content: string) => {
  writeFileSync(file, content);
  const future = new Date(Date.now() + 10000);
  utimesSync(file, future, future);
};

beforeEach(() => {
  // Within the project, so templates can import packages
  root = mkdtempSync(join(__dirname, 'build-react-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('React templates', () => {
  it('renders documents with a doctype', async () => {
    await site(resolve(__dirname, 'react')).render();

    expect(read('index.html')).toMatchSnapshot();
  });

  it('renders fragments without a doctype and escapes text', async () => {
    await site(resolve(__dirname, 'react')).render();

    const html = read('a/index.html');

    expect(html).toMatch(
      /^<link rel="preload" as="image" href="\/a\/a.gif"\/>/,
    );
    expect(html).toContain('<h1>A</h1>');
    expect(html).toContain('<p>&lt;Lorem ipsum');
    expect(html).toContain('<img src="/a/a.gif" width="1" height="1" alt=""/>');
  });

  it('expands shortcodes with the page being rendered or a given one', async () => {
    const templates = join(root, 'templates');
    mkdirSync(templates);
    writeFileSync(join(templates, 'home.tsx'), 'export default () => null;');
    writeFileSync(
      join(templates, 'page.tsx'),
      `import { Shortcodes } from '${resolve(__dirname, '..', 'react.ts')}';
      export default ({ page }) => (
        <>
          <p><Shortcodes text="(title: x) <b>raw</b>" /></p>
          <Shortcodes text="(title: x)" context={page.genesis} />
        </>
      );`,
    );

    await site(templates, {
      shortcodes: { title: (_, page) => `<i>${page.title}</i>` },
    }).render();

    expect(read('a/index.html')).toEqual(
      '<p><i>A</i> <b>raw</b></p><i>Home</i>',
    );
  });

  it('collects shortcodes in the rendering context', () => {
    // The context the adapter provides for every template
    const { Provider } = (globalThis as Record<symbol, Context<unknown>>)[
      Symbol.for('cms.react.context')
    ]!;
    const rendering = {
      template: { shortcodes: (text: string) => text.toUpperCase() },
      chunks: [],
    };

    expect(
      renderToStaticMarkup(
        createElement(
          Provider,
          { value: rendering },
          createElement(Shortcodes, { text: 'a' }),
          createElement(Shortcodes, { text: 'b' }),
        ),
      ),
    ).toEqual(
      '<cms-shortcodes data-index="0"></cms-shortcodes><cms-shortcodes data-index="1"></cms-shortcodes>',
    );
    expect(rendering.chunks).toEqual(['A', 'B']);
  });

  it('removes placeholders without shortcodes', async () => {
    const templates = join(root, 'templates');
    mkdirSync(templates);
    writeFileSync(join(templates, 'home.tsx'), 'export default () => null;');
    writeFileSync(
      join(templates, 'page.tsx'),
      'export default () => <p><cms-shortcodes data-index="9" /></p>;',
    );

    await site(templates).render();

    expect(read('a/index.html')).toEqual('<p></p>');
  });

  it('requires templates for shortcodes', () => {
    expect(() =>
      renderToStaticMarkup(createElement(Shortcodes, { text: 'Text' })),
    ).toThrow('Shortcodes can only be used in templates rendered by cms');
  });

  it('renders trusted HTML (deprecated)', () => {
    expect(
      renderToStaticMarkup(createElement(Html, { html: '<b>Bold</b>' })),
    ).toEqual('<div><b>Bold</b></div>');
    expect(
      renderToStaticMarkup(
        createElement(Html, { html: '<b>Bold</b>', as: 'p', id: 'text' }),
      ),
    ).toEqual('<p id="text"><b>Bold</b></p>');
  });

  it('uses a custom doctype', async () => {
    await site(resolve(__dirname, 'react'), {
      template: react({ doctype: '<!DOCTYPE html>\n' }),
    }).render();

    expect(read('index.html')).toMatch(/^<!DOCTYPE html>\n<html lang="en">/);
  });

  it('recompiles templates after changes of them or their imports', async () => {
    const templates = join(root, 'templates');
    mkdirSync(join(templates, 'components'), { recursive: true });
    writeFileSync(
      join(templates, 'components', 'title.tsx'),
      'export const Title = ({ children }) => <h1>{children}</h1>;',
    );
    writeFileSync(
      join(templates, 'page.tsx'),
      `import { Title } from './components/title';
      export default ({ page }) => <Title>{page.title}</Title>;`,
    );
    cpSync(join(templates, 'page.tsx'), join(templates, 'home.tsx'));

    const instance = site(templates);
    await instance.render();
    expect(read('a/index.html')).toEqual('<h1>A</h1>');

    change(
      join(templates, 'components', 'title.tsx'),
      'export const Title = ({ children }) => <h2>{children}</h2>;',
    );
    expect(await instance.render()).toMatchObject({
      pages: { written: 6, unchanged: 0 },
    });
    expect(read('a/index.html')).toEqual('<h2>A</h2>');

    change(
      join(templates, 'page.tsx'),
      `import { Title } from './components/title';
      export default ({ page }) => <Title>{page.title}!</Title>;`,
    );
    expect(await instance.render()).toMatchObject({
      pages: { written: 5, unchanged: 1 },
    });
    expect(read('a/index.html')).toEqual('<h2>A!</h2>');

    expect(await instance.render()).toMatchObject({
      pages: { written: 0, unchanged: 6 },
    });
  });

  it('supports Node.js built-ins and packages', async () => {
    const templates = join(root, 'templates');
    mkdirSync(templates);
    writeFileSync(
      join(templates, 'page.tsx'),
      `import { basename } from 'node:path';
      import { kebabCase } from 'lodash-es';
      export default ({ page }) => <p>{basename(page.output)} {kebabCase(page.title)}</p>;`,
    );
    cpSync(join(templates, 'page.tsx'), join(templates, 'home.tsx'));

    await site(templates).render();

    expect(read('a/index.html')).toEqual('<p>index.html a</p>');
  });

  it('refers to templates instead of compiled code in stack traces', async () => {
    const templates = join(root, 'templates');
    mkdirSync(templates);
    writeFileSync(join(templates, 'home.tsx'), 'export default () => null;');
    writeFileSync(
      join(templates, 'page.tsx'),
      `export default () => { throw new Error('Broken'); };`,
    );

    const error = await site(templates)
      .render()
      .catch((error: Error) => error);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).stack).toContain(join(templates, 'page.tsx'));
    expect((error as Error).stack).not.toContain('data:');
  });

  it('passes on thrown values other than errors', async () => {
    const templates = join(root, 'templates');
    mkdirSync(templates);
    writeFileSync(join(templates, 'home.tsx'), 'export default () => null;');
    writeFileSync(
      join(templates, 'page.tsx'),
      `export default () => { throw 'Broken'; };`,
    );

    await expect(site(templates).render()).rejects.toEqual('Broken');
  });

  it('requires the template context', async () => {
    await expect(react()('page.tsx', {})).rejects.toThrow(
      'Missing template context',
    );
  });

  it('reports errors and recovers once they are fixed', async () => {
    const templates = join(root, 'templates');
    mkdirSync(templates);
    const page = join(templates, 'page.tsx');
    writeFileSync(join(templates, 'home.tsx'), 'export default () => null;');

    const instance = site(templates);

    writeFileSync(page, 'export default () => <p>;');
    await expect(instance.render()).rejects.toThrow('Unexpected end of file');

    change(page, 'export const Page = () => <p />;');
    await expect(instance.render()).rejects.toThrow(
      `Missing default export of a component: ${page}`,
    );

    change(page, `import missing from 'does-not-exist';`);
    await expect(instance.render()).rejects.toThrow(
      'Could not resolve "does-not-exist"',
    );

    // Fixed via a component, which gets removed again afterwards
    writeFileSync(join(templates, 'text.tsx'), 'export const text = "Fixed";');
    change(
      page,
      `import { text } from './text';
      export default () => <p>{text}</p>;`,
    );
    await instance.render();
    expect(read('a/index.html')).toEqual('<p>Fixed</p>');

    renameSync(join(templates, 'text.tsx'), join(templates, 'other.tsx'));
    await expect(instance.render()).rejects.toThrow('Could not resolve');
  });
});
