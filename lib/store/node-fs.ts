// DataFs over a folder on disk with node:fs (tests, scripts).
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { DataFs } from './fs-store.ts';

export function nodeFs(root: string): DataFs {
  const abs = (p: string) => join(resolve(root), p);
  return {
    readText: p => readFile(abs(p), 'utf8'),
    writeText: (p, text) => writeFile(abs(p), text, 'utf8'),
    list: async dir =>
      existsSync(abs(dir))
        ? (await readdir(abs(dir), { withFileTypes: true })).filter(e => e.isFile()).map(e => e.name)
        : [],
    listDirs: async dir =>
      existsSync(abs(dir))
        ? (await readdir(abs(dir), { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name)
        : [],
    exists: async p => existsSync(abs(p)),
    remove: async p => void (await rm(abs(p), { force: true })),
    mkdirp: async dir => void (await mkdir(abs(dir), { recursive: true })),
  };
}
