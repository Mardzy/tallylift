// DataFs over a real folder, through Tauri's fs plugin (desktop and Android app storage).
import { dirname, join } from '@tauri-apps/api/path';
import { exists, mkdir, readDir, readTextFile, remove, writeTextFile } from '@tauri-apps/plugin-fs';
import type { DataFs } from '../../lib/store/fs-store';

export function tauriFs(root: string): DataFs {
  const abs = (rel: string) => join(root, ...rel.split('/').filter(Boolean));
  return {
    readText: async p => readTextFile(await abs(p)),
    writeText: async (p, text) => {
      const file = await abs(p);
      // writeTextFile does not create folders: a first write into a fresh root (a new GitHub copy) would fail.
      await mkdir(await dirname(file), { recursive: true });
      await writeTextFile(file, text);
    },
    list: async dir =>
      (await exists(await abs(dir))) ? (await readDir(await abs(dir))).filter(e => e.isFile).map(e => e.name) : [],
    listDirs: async dir =>
      (await exists(await abs(dir))) ? (await readDir(await abs(dir))).filter(e => e.isDirectory).map(e => e.name) : [],
    exists: async p => exists(await abs(p)),
    remove: async p => ((await exists(await abs(p))) ? remove(await abs(p)) : undefined),
    mkdirp: async dir => mkdir(await abs(dir), { recursive: true }),
  };
}
