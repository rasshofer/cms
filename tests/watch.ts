import {
  cpSync,
  existsSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
  appendFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  watch,
  type PartialOptions,
  type RenderResult,
  type Watcher,
  type WatchOptions,
} from '../cms.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

type Event =
  | { type: 'build'; result: RenderResult; changes: string[] }
  | { type: 'error'; error: unknown };

let root: string;
let watcher: Watcher | undefined;

const config = (custom: PartialOptions = {}): PartialOptions => ({
  paths: {
    content: join(root, 'content'),
    templates: join(root, 'templates'),
    output: join(root, 'output'),
  },
  extensions: {
    templates: ['ejs'],
  },
  ...custom,
});

// Starts watching and returns a function resolving with the next event
const start = (
  options: PartialOptions | (() => PartialOptions) = config(),
  watchOptions: WatchOptions = {},
) => {
  const events: Event[] = [];
  const waiting: ((event: Event) => void)[] = [];
  const push = (event: Event) => {
    const resolve = waiting.shift();
    if (resolve) {
      resolve(event);
    } else {
      events.push(event);
    }
  };

  watcher = watch(options, {
    delay: 50,
    ...watchOptions,
    onBuild: (result, { changes }) => push({ type: 'build', result, changes }),
    onError: (error) => push({ type: 'error', error }),
  });

  const next = () =>
    new Promise<Event>((resolve) => {
      const event = events.shift();
      if (event) {
        resolve(event);
      } else {
        waiting.push(resolve);
      }
    });

  // Resolves with `undefined` if nothing happens within the given time
  const none = async (ms = 400) => {
    await sleep(ms);
    return events.shift();
  };

  // Resolves with the initial build once watching is reliable (on macOS, all
  // recursive watchers of a process share one FSEvents stream which restarts
  // whenever watchers are added or removed, e.g. by previous tests)
  const ready = async () => {
    const event = await next();
    await sleep(150);
    return event;
  };

  return { next, none, ready };
};

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'cms-'));
  cpSync(resolve(__dirname, 'content'), join(root, 'content'), {
    recursive: true,
  });
  cpSync(resolve(__dirname, 'templates'), join(root, 'templates'), {
    recursive: true,
  });
  // Let file system events of the copies settle before watching
  await sleep(100);
});

afterEach(async () => {
  await watcher?.close();
  watcher = undefined;
  rmSync(root, { recursive: true, force: true });
});

describe('Watch mode', { timeout: 10000 }, () => {
  it('builds initially and after changes', async () => {
    const { next, ready } = start();

    const initial = await ready();
    expect(initial).toMatchObject({
      type: 'build',
      result: { pages: { written: 6 } },
      changes: [],
    });

    const file = join(root, 'content', '3-c', 'page.md');
    appendFileSync(file, ' Changed');

    const rebuild = await next();
    expect(rebuild).toMatchObject({
      type: 'build',
      result: { pages: { written: 1, unchanged: 5 } },
    });
    expect(rebuild.type === 'build' && rebuild.changes).toContain(file);
  });

  it('rebuilds after template changes', async () => {
    const { next, ready } = start();
    await ready();

    appendFileSync(join(root, 'templates', 'page.ejs'), '<footer></footer>');

    expect(await next()).toMatchObject({
      type: 'build',
      result: { pages: { written: 5, unchanged: 1 } },
    });
  });

  it('builds once for a burst of changes', async () => {
    const { next, none, ready } = start();
    await ready();

    appendFileSync(join(root, 'content', '1-a', 'page.md'), ' Changed');
    appendFileSync(join(root, 'content', '2-b', 'page.md'), ' Changed');
    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');

    expect(await next()).toMatchObject({
      type: 'build',
      result: { pages: { written: 3 } },
    });
    expect(await none()).toBeUndefined();
  });

  it('applies the setup before every build', async () => {
    const { next, ready } = start(config(), {
      setup: (site) => {
        site.page('/b').addVirtualPage({
          identifier: 'b/virtual',
          template: 'page',
          title: 'Virtual',
          text: 'Virtual',
        });
      },
    });
    await ready();

    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');

    expect(await next()).toMatchObject({
      type: 'build',
      result: { pages: { written: 1, unchanged: 6 }, removed: 0 },
    });
    expect(existsSync(join(root, 'output', 'b', 'virtual', 'index.html'))).toBe(
      true,
    );
  });

  it('reports errors and keeps watching', async () => {
    const { next, ready } = start();
    await ready();

    const page = join(root, 'content', '3-c', 'page.md');
    const missing = join(root, 'content', '3-c', 'missing.md');
    renameSync(page, missing);

    const failed = await next();
    expect(failed.type === 'error' && String(failed.error)).toContain(
      'Missing template: missing',
    );

    renameSync(missing, page);

    expect(await next()).toMatchObject({ type: 'build' });
  });

  it('ignores changes made by its own builds', async () => {
    // Output and types within the watched content directory
    const { none, ready } = start(
      config({
        paths: {
          content: join(root, 'content'),
          templates: join(root, 'templates'),
          output: join(root, 'content', 'output'),
        },
        types: join(root, 'content', 'cms-env.d.ts'),
      }),
    );

    expect(await ready()).toMatchObject({ type: 'build' });
    expect(existsSync(join(root, 'content', 'cms-env.d.ts'))).toBe(true);
    expect(await none()).toBeUndefined();
  });

  it('re-evaluates the configuration and watches included files', async () => {
    const file = join(root, 'cms.json');
    writeFileSync(file, '{}');
    let calls = 0;

    const { next, ready } = start(
      () => {
        calls += 1;
        return config();
      },
      { include: [file] },
    );
    await ready();

    writeFileSync(file, '{ "changed": true }');

    const rebuild = await next();
    expect(rebuild.type === 'build' && rebuild.changes).toEqual([file]);
    expect(calls).toEqual(2);
  });

  it('keeps watching directories recursively if included files are within them', async () => {
    const file = join(root, 'content', 'notes.txt');
    writeFileSync(file, 'Notes');

    const { next, ready } = start(config(), { include: [file] });
    await ready();

    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');

    expect(await next()).toMatchObject({ type: 'build' });
  });

  it('does not run builds concurrently', async () => {
    let builds = 0;
    const { next, none, ready } = start(config(), {
      setup: async () => {
        builds += 1;
        if (builds === 2) {
          // Changes during this build must lead to exactly one more build
          appendFileSync(join(root, 'content', '1-a', 'page.md'), ' Changed');
          await sleep(200);
          appendFileSync(join(root, 'content', '2-b', 'page.md'), ' Changed');
          await sleep(200);
        }
      },
    });
    await ready();

    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');

    await next();
    await next();
    expect(await none()).toBeUndefined();
    expect(builds).toEqual(3);
  });

  it('follows changed paths in the configuration', async () => {
    cpSync(join(root, 'templates'), join(root, 'other-templates'), {
      recursive: true,
    });
    let templates = join(root, 'templates');
    const { next, none, ready } = start(() =>
      config({
        paths: {
          content: join(root, 'content'),
          templates,
          output: join(root, 'output'),
        },
      }),
    );
    await ready();

    templates = join(root, 'other-templates');
    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');
    await next();

    // Old templates are not watched anymore, new ones are
    appendFileSync(join(root, 'templates', 'page.ejs'), '<footer></footer>');
    expect(await none()).toBeUndefined();

    appendFileSync(
      join(root, 'other-templates', 'page.ejs'),
      '<footer></footer>',
    );
    expect(await next()).toMatchObject({ type: 'build' });
  });

  it('logs errors by default', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let builds = 0;

    try {
      watcher = watch(
        config({
          paths: {
            content: join(root, 'does-not-exist'),
            templates: join(root, 'templates'),
          },
        }),
        { setup: () => void (builds += 1) },
      );
      await sleep(200);

      // `setup` still runs, rendering fails
      expect(builds).toEqual(1);
      expect(String(log.mock.calls[0]?.[0])).toContain('Missing genesis page.');
    } finally {
      log.mockRestore();
    }
  });

  it('finishes a running build when closed and skips pending ones', async () => {
    let builds = 0;
    const { next, none, ready } = start(config(), {
      setup: async () => {
        builds += 1;
        if (builds === 2) {
          appendFileSync(join(root, 'content', '1-a', 'page.md'), ' Changed');
          await sleep(300);
        }
      },
    });
    await ready();

    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');
    await sleep(150);
    await watcher?.close();

    expect(await next()).toMatchObject({ type: 'build' });
    expect(await none()).toBeUndefined();
    expect(builds).toEqual(2);
  });

  it('stops watching when closed', async () => {
    const { none, ready } = start();
    await ready();

    await watcher?.close();
    appendFileSync(join(root, 'content', '3-c', 'page.md'), ' Changed');

    expect(await none()).toBeUndefined();
  });
});
