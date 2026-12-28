// DataFs over a real folder, through Tauri's fs plugin (desktop and Android app storage).
import { dirname, join } from '@tauri-apps/api/path';
import { exists, mkdir, readDir, readTextFile, remove, writeTextFile } from '@tauri-apps/plugin-fs';
import type { DataFs } from '../../lib/store/fs-store';

/** A file or folder operation the device refused, as opposed to a file that is simply not there yet. */
export class DataFileError extends Error {
  override name = 'DataFileError';
}

/**
 * Tauri's plugin calls reject with a plain string, and the screens show `error.message`: make it an Error that names the
 * file or folder that failed.
 */
async function named<T>(path: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (e) {
    throw new DataFileError(`${path || 'data folder'}: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
  }
}

export function tauriFs(root: string): DataFs {
  const abs = (rel: string) => join(root, ...rel.split('/').filter(Boolean));
  const entries = async (dir: string) => ((await exists(await abs(dir))) ? readDir(await abs(dir)) : []);
  return {
    readText: p => named(p, async () => readTextFile(await abs(p))),
    writeText: (p, text) =>
      named(p, async () => {
        const file = await abs(p);
        // writeTextFile does not create folders: a first write into a fresh root (a new GitHub copy) would fail.
        await mkdir(await dirname(file), { recursive: true });
        await writeTextFile(file, text);
      }),
    list: dir => named(dir, async () => (await entries(dir)).filter(e => e.isFile).map(e => e.name)),
    listDirs: dir => named(dir, async () => (await entries(dir)).filter(e => e.isDirectory).map(e => e.name)),
    exists: p => named(p, async () => exists(await abs(p))),
    remove: p => named(p, async () => ((await exists(await abs(p))) ? remove(await abs(p)) : undefined)),
    mkdirp: dir => named(dir, async () => mkdir(await abs(dir), { recursive: true })),
  };
}
