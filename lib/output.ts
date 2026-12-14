import {
  copyFile,
  readFile,
  readdir,
  rm,
  rmdir,
  stat,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';

export type RenderResult = {
  pages: { written: number; unchanged: number };
  files: { copied: number; unchanged: number };
  removed: number;
};

const readIfExists = async (file: string): Promise<string | undefined> => {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return undefined;
  }
};

// Returns whether the file was (re)written
export const writeIfChanged = async (
  file: string,
  content: string,
): Promise<boolean> => {
  if ((await readIfExists(file)) === content) {
    return false;
  }

  await writeFile(file, content);
  return true;
};

// Returns whether the file was (re)copied; copies get the modification time of
// their source so unchanged files can be detected by size and modification
// time during the next build
export const copyIfChanged = async (
  source: string,
  destination: string,
): Promise<boolean> => {
  const [sourceStats, destinationStats] = await Promise.all([
    stat(source),
    stat(destination).catch(() => undefined),
  ]);

  if (
    destinationStats?.isFile() &&
    destinationStats.size === sourceStats.size &&
    Math.abs(destinationStats.mtimeMs - sourceStats.mtimeMs) < 1
  ) {
    return false;
  }

  await copyFile(source, destination);
  await utimes(destination, sourceStats.atime, sourceStats.mtime);
  return true;
};

// Removes everything within the directory that is not listed in `keep` and
// returns the number of removed files
export const prune = async (
  directory: string,
  keep: Set<string>,
): Promise<number> => {
  const entries = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  const stale = entries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !keep.has(file));

  await Promise.all(stale.map((file) => rm(file, { force: true })));

  // Remove directories which became empty, deepest first
  const directories = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort((a, b) => b.length - a.length);

  for (const path of directories) {
    if ((await readdir(path)).length === 0) {
      await rmdir(path);
    }
  }

  return stale.length;
};
