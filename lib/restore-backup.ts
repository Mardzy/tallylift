// Restore from a backup, step 2 (#973): choose which of the files read from the zip to write, and write them.
// Nothing is deleted: files that are not in the backup stay.
import type { BackupFile } from './import-zip.ts';
import type { DataFs } from './store/fs-store.ts';
import { COPIES, inDataScope } from './store/synced-fs.ts';

export interface RestorePlan {
  /** The files that are new or differ from what the folder holds now. */
  writes: BackupFile[];
  replaced: number;
  added: number;
  /** Logged and planned days in the backup. */
  days: number;
}

export type RestorePlanResult = { ok: true; plan: RestorePlan } | { ok: false; error: 'name_clash'; path: string };

/** A write failed. `undone` says whether every file was put back as it was. */
export class RestoreError extends Error {
  constructor(
    message: string,
    readonly undone: boolean,
  ) {
    super(message);
  }
}

const DAY = /^athletes\/[^/]+\/log\/[^/]+\.md$/;

/** A backup of a picked folder also holds the folder's other files; only the app's data and conflict copies go back. */
const isRestored = (path: string) => inDataScope(path) || path.startsWith(`${COPIES}/`);

/** How macOS and Windows may see a name: case, Unicode form and trailing dots and spaces don't tell names apart. */
const foldPath = (path: string) =>
  path
    .normalize('NFC')
    .toLowerCase()
    .split('/')
    .map(part => part.replace(/[. ]+$/, ''))
    .join('/');

/** The second of two paths that would land on one file, or use one name as both a file and a folder. */
function clash(files: BackupFile[]): string | null {
  const keys = files.map(f => ({ key: `${foldPath(f.path)}/`, path: f.path }));
  keys.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return keys.find((k, i) => i > 0 && k.key.startsWith(keys[i - 1]!.key))?.path ?? null;
}

const read = async (fs: DataFs, path: string) => ((await fs.exists(path)) ? fs.readText(path) : null);

/** Compares the backup with the folder. Writes nothing. */
export async function planRestore(fs: DataFs, files: BackupFile[]): Promise<RestorePlanResult> {
  const wanted = files.filter(f => isRestored(f.path));
  const path = clash(wanted);
  if (path !== null) return { ok: false, error: 'name_clash', path };
  const plan: RestorePlan = { writes: [], replaced: 0, added: 0, days: wanted.filter(f => DAY.test(f.path)).length };
  for (const file of wanted) {
    const now = await read(fs, file.path);
    if (now === file.text) continue;
    if (now === null) plan.added++;
    else plan.replaced++;
    plan.writes.push(file);
  }
  return { ok: true, plan };
}

async function write(fs: DataFs, path: string, text: string): Promise<void> {
  const dir = path.split('/').slice(0, -1).join('/');
  if (dir) await fs.mkdirp(dir);
  await fs.writeText(path, text);
}

/**
 * Writes the files. Every file is read first, so a failure part way puts back what was there and removes what was
 * added.
 */
export async function applyRestore(fs: DataFs, writes: BackupFile[]): Promise<void> {
  const before: (string | null)[] = [];
  for (const file of writes) before.push(await read(fs, file.path));
  let done = 0;
  try {
    for (const file of writes) {
      // Counted before the write: one that fails part way may still have changed the file.
      done++;
      await write(fs, file.path, file.text);
    }
  } catch (error) {
    let undone = true;
    for (let i = done - 1; i >= 0; i--) {
      const { path } = writes[i]!;
      const old = before[i] ?? null;
      try {
        if (old === null) await fs.remove(path);
        else if ((await read(fs, path)) !== old) await write(fs, path, old);
      } catch {
        undone = false;
      }
    }
    throw new RestoreError(error instanceof Error ? error.message : String(error), undone);
  }
}
