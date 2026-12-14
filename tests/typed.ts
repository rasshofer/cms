import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import cms from '../cms.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const site = cms({
  paths: {
    content: resolve(__dirname, 'content'),
    templates: resolve(__dirname, 'templates'),
  },
  extensions: {
    templates: ['ejs'],
  },
});

const invalid = cms({
  paths: {
    content: resolve(__dirname, 'invalid'),
  },
});

describe('Typed pages', () => {
  it('finds pages by URL', () => {
    expect(site.page('/').title).toEqual('Home');
    expect(site.page('/b/a').identifier).toEqual('b/a');
    expect(() => site.page('/does-not-exist')).toThrow(
      'Missing page: /does-not-exist',
    );
  });

  it('finds pages by pattern', () => {
    const urls = (pattern: string) =>
      site.pages(pattern).map((page) => page.identifier);

    expect(urls('/$section')).toEqual(['a', 'b', 'c', 'd']);
    expect(urls('/b/$slug')).toEqual(['b/a']);
    expect(urls('/$section/a')).toEqual(['b/a']);
    expect(urls('/a')).toEqual(['a']);
    expect(urls('/nothing/$slug')).toEqual([]);
  });

  it('handles a missing genesis page', () => {
    expect(() => invalid.page('/')).toThrow('Missing genesis page.');
    expect(() => invalid.pages('/$section')).toThrow('Missing genesis page.');
    expect(() => invalid.types()).toThrow('Missing genesis page.');
  });

  it('generates types matching the committed type test fixture', () => {
    expect(site.types()).toEqual(
      readFileSync(resolve(__dirname, 'types', 'cms-env.d.ts'), 'utf8'),
    );
  });

  it('includes virtual pages and their value types', () => {
    const custom = cms({ paths: { content: resolve(__dirname, 'content') } });

    custom.page('/b').addVirtualPage({
      identifier: 'b/virtual',
      template: 'page',
      title: 'Virtual',
      count: 3,
      published: true,
      tags: ['a'],
    });

    const types = custom.types();

    expect(types).toContain('"/b/virtual": {');
    expect(types).toContain('"count": number;');
    expect(types).toContain('"published": boolean;');
    expect(types).toContain('"tags": unknown;');
    expect(types).toContain('children: "/b/a" | "/b/virtual";');
    // Virtual page without `text` makes the field optional for the template
    expect(types).toContain('"text"?: string;');
  });

  it('writes types during rendering if configured', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cms-'));
    const file = join(root, 'types', 'cms-env.d.ts');
    const render = () =>
      cms({
        types: file,
        paths: {
          content: resolve(__dirname, 'content'),
          templates: resolve(__dirname, 'templates'),
          output: join(root, 'output'),
        },
        extensions: {
          templates: ['ejs'],
        },
      }).render();

    try {
      await render();
      expect(readFileSync(file, 'utf8')).toEqual(site.types());

      const { mtimeMs } = statSync(file);
      await render();
      expect(statSync(file).mtimeMs).toEqual(mtimeMs);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
