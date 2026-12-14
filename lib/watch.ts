import {
  existsSync,
  statSync,
  watch as watchPath,
  type FSWatcher,
} from 'node:fs';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import { performance } from 'node:perf_hooks';
import type { Cms } from '../cms.js';
import type { RenderResult } from './output.js';
import type { Options, PartialOptions } from './types.js';

export type WatchOptions = {
  /** Called with every new instance before it is built (e.g. to add virtual pages) */
  setup?: (site: Cms) => void | Promise<void>;
  /** Called after every successful build */
  onBuild?: (
    result: RenderResult,
    info: { duration: number; changes: string[] },
  ) => void;
  /** Called for every failed build (watching continues) */
  onError?: (error: unknown) => void;
  /** Additional files or directories to watch */
  include?: string[];
  /** Milliseconds to wait for further changes before building */
  delay?: number;
};

export type Watcher = {
  /** Stops watching and waits for a running build to finish */
  close: () => Promise<void>;
};

const isWithin = (path: string, directory: string): boolean => {
  const relativePath = relative(directory, path);
  return (
    relativePath !== '..' &&
    !relativePath.startsWith(`..${sep}`) &&
    !isAbsolute(relativePath)
  );
};

export const createWatch =
  (cms: (config: PartialOptions) => Cms) =>
  (
    config: PartialOptions | (() => PartialOptions | Promise<PartialOptions>),
    {
      setup,
      onBuild,
      onError = (error) => console.error(error),
      include = [],
      delay = 100,
    }: WatchOptions = {},
  ): Watcher => {
    const watchers = new Map<string, FSWatcher>();
    let changes = new Set<string>();
    let options: Options | undefined;
    let timeout: NodeJS.Timeout | undefined;
    let running: Promise<void> | undefined;
    let pending = false;
    let closed = false;

    const ignored = (path: string): boolean =>
      !!options &&
      (isWithin(path, options.paths.output) ||
        (!!options.types && path === resolve(options.types)));

    const schedule = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        void build();
      }, delay);
    };

    // Directories are watched recursively, files via their parent directory
    // (editors often save files by replacing them)
    const sync = (paths: string[]) => {
      // Directory → file to watch within it (`undefined` = recursively)
      const targets = new Map<string, string | undefined>();

      paths
        .map((path) => resolve(path))
        .filter((path) => existsSync(path))
        .forEach((path) => {
          if (statSync(path).isDirectory()) {
            targets.set(path, undefined);
          } else if (!targets.has(dirname(path))) {
            targets.set(dirname(path), basename(path));
          }
        });

      const key = (directory: string, file?: string) =>
        `${directory}\0${file ?? ''}`;
      const keys = new Set(
        [...targets].map(([directory, file]) => key(directory, file)),
      );

      watchers.forEach((watcher, existing) => {
        if (!keys.has(existing)) {
          watcher.close();
          watchers.delete(existing);
        }
      });

      targets.forEach((file, directory) => {
        if (watchers.has(key(directory, file))) {
          return;
        }

        const watcher = watchPath(
          directory,
          { recursive: !file },
          (_, filename) => {
            if (file && filename !== file) {
              return;
            }
            // Only platforms without file name support omit `filename`
            /* v8 ignore next */
            const path = join(directory, filename ?? '');
            if (!ignored(path)) {
              changes.add(path);
              schedule();
            }
          },
        );
        watcher.on('error', onError);
        watchers.set(key(directory, file), watcher);
      });
    };

    const run = async () => {
      const start = performance.now();
      const changed = [...changes];
      changes = new Set();

      try {
        const site = cms(
          typeof config === 'function' ? await config() : config,
        );
        options = site.config();
        sync([options.paths.content, options.paths.templates, ...include]);

        await setup?.(site);
        const result = await site.render();

        onBuild?.(result, {
          duration: performance.now() - start,
          changes: changed,
        });
      } catch (error) {
        onError(error);
      }
    };

    const build = async (): Promise<void> => {
      if (closed) {
        return;
      }
      if (running) {
        pending = true;
        return;
      }

      running = run();
      await running;
      running = undefined;

      if (pending) {
        pending = false;
        await build();
      }
    };

    sync(include);
    void build();

    return {
      close: async () => {
        closed = true;
        clearTimeout(timeout);
        watchers.forEach((watcher) => watcher.close());
        watchers.clear();
        await running;
      },
    };
  };
