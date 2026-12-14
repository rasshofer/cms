import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import cms from '../cms.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

let root: string;

const setup = (incremental = true) =>
  cms({
    incremental,
    paths: {
      content: join(root, 'content'),
      templates: resolve(__dirname, 'templates'),
      output: join(root, 'output'),
    },
    extensions: {
      templates: ['ejs'],
    },
  });

const output = (...paths: string[]) => join(root, 'output', ...paths);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'cms-'));
  cpSync(resolve(__dirname, 'content'), join(root, 'content'), {
    recursive: true,
  });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('Incremental builds', () => {
  it('writes everything during the first build', async () => {
    const result = await setup().render();

    expect(result).toEqual({
      pages: { written: 6, unchanged: 0 },
      files: { copied: 2, unchanged: 0 },
      removed: 0,
    });
  });

  it('skips unchanged pages and files', async () => {
    await setup().render();

    const page = statSync(output('index.html')).mtimeMs;
    const file = statSync(output('a', 'a.gif')).mtimeMs;
    const result = await setup().render();

    expect(result).toEqual({
      pages: { written: 0, unchanged: 6 },
      files: { copied: 0, unchanged: 2 },
      removed: 0,
    });
    expect(statSync(output('index.html')).mtimeMs).toEqual(page);
    expect(statSync(output('a', 'a.gif')).mtimeMs).toEqual(file);
  });

  it('only writes changed pages', async () => {
    await setup().render();

    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');
    const result = await setup().render();

    expect(result.pages).toEqual({ written: 1, unchanged: 5 });
    expect(readFileSync(output('c', 'index.html'), 'utf8')).toContain(
      'Changed',
    );
  });

  it('copies changed files', async () => {
    await setup().render();

    const source = join(root, 'content', '1-a', 'b.gif');
    appendFileSync(source, 'x');
    const result = await setup().render();

    expect(result.files).toEqual({ copied: 1, unchanged: 1 });
    expect(readFileSync(output('a', 'b.gif'))).toEqual(readFileSync(source));
  });

  it('copies files with the same size but a different modification time', async () => {
    await setup().render();

    const source = join(root, 'content', '1-a', 'b.gif');
    utimesSync(source, new Date(2000, 0, 1), new Date(2000, 0, 1));
    const result = await setup().render();

    expect(result.files).toEqual({ copied: 1, unchanged: 1 });
  });

  it('restores modified or deleted output', async () => {
    await setup().render();

    writeFileSync(output('index.html'), 'Modified');
    rmSync(output('a', 'a.gif'));
    const result = await setup().render();

    expect(result.pages).toEqual({ written: 1, unchanged: 5 });
    expect(result.files).toEqual({ copied: 1, unchanged: 1 });
    expect(readFileSync(output('index.html'), 'utf8')).toContain('Home');
    expect(existsSync(output('a', 'a.gif'))).toEqual(true);
  });

  it('removes stale output', async () => {
    await setup().render();

    mkdirSync(output('stale', 'nested'), { recursive: true });
    writeFileSync(output('stale', 'nested', 'index.html'), 'Stale');
    writeFileSync(output('a', 'stale.gif'), 'Stale');
    rmSync(join(root, 'content', '3-c'), { recursive: true });
    const result = await setup().render();

    expect(result.removed).toEqual(3);
    expect(existsSync(output('stale'))).toEqual(false);
    expect(existsSync(output('a', 'stale.gif'))).toEqual(false);
    expect(existsSync(output('c'))).toEqual(false);
    expect(existsSync(output('a', 'index.html'))).toEqual(true);
  });

  it('rebuilds everything if disabled', async () => {
    await setup(false).render();

    writeFileSync(output('stale.html'), 'Stale');
    const result = await setup(false).render();

    expect(result).toEqual({
      pages: { written: 6, unchanged: 0 },
      files: { copied: 2, unchanged: 0 },
      removed: 0,
    });
    expect(existsSync(output('stale.html'))).toEqual(false);
  });
});

describe('Image dimensions', () => {
  it('handles dimensions located beyond the first 512 KiB', async () => {
    // JPEG with ~576 KiB of APP1 segments in front of its SOF0 segment
    const app1 = Buffer.concat([
      Buffer.from([0xff, 0xe1, 0xff, 0xff]),
      Buffer.alloc(0xffff - 2),
    ]);
    const sof0 = Buffer.from([
      0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03, 0x03, 0x01, 0x22,
      0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    ]);
    writeFileSync(
      join(root, 'content', '1-a', 'large.jpg'),
      Buffer.concat([
        Buffer.from([0xff, 0xd8]),
        ...Array.from({ length: 9 }, () => app1),
        sof0,
        Buffer.from([0xff, 0xd9]),
      ]),
    );

    const [a] = setup().get()!.children;
    const image = a.images.find((item) => item.identifier === 'a/large.jpg');

    expect(image?.width).toEqual(3);
    expect(image?.height).toEqual(2);
  });
});
