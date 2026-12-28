// Restore from a backup, step 2 (#973): choose which of the files read from the zip to write, and write them.
// Files that are not in the backup stay, apart from the ones the caller names as leftovers of the sample data (#1004).
import type { BackupFile } from './import-zip.ts';
import { CARDIO_HEADING } from './cardio-line.ts';
import { parseLog, section } from './parse-log.ts';
import type { DataFs } from './store/fs-store.ts';
import { supersetOf } from './superset.ts';
import { COPIES, inDataScope } from './store/synced-fs.ts';

/** A sample file that may make way for the backup, and its text as bundled ("" for one added to the sample). */
export interface Leftover {
  path: string;
  bundled: string;
}

export interface RestorePlan {
  /** The files that are new or differ from what the folder holds now. */
  writes: BackupFile[];
  /** Sample files that are removed, as the backup has none of that name. */
  removes: string[];
  /** Dates of the days that lose something logged, by being replaced or removed, oldest first. */
  losing: string[];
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

const DAY = /^athletes\/[^/]+\/log\/([^/]+)\.md$/;

/**
 * What a person logged in a day: each set, warm-up set, note, activity and notes line, and which exercises they put in
 * a superset (#971). Planned sets are not counted.
 */
function logged(text: string): string[] {
  const md = text.replace(/\r\n?/g, '\n');
  const log = parseLog(md);
  // Warm-ups are told apart from working sets (#971), so one can't stand in for the other.
  const sets = [
    { kind: 'actual', rows: log.actual },
    { kind: 'warmup', rows: log.warmup ?? [] },
  ].flatMap(({ kind, rows }) =>
    rows.flatMap(({ exercise, sets: done, note }) =>
      [...done, ...(note === undefined ? [] : [note])].map(item =>
        JSON.stringify([kind, exercise.toLowerCase(), item]),
      ),
    ),
  );
  const supersets = log.plan.flatMap(({ exercise, note }) => {
    const letter = supersetOf(note);
    return letter ? [JSON.stringify(['superset', exercise.toLowerCase(), letter])] : [];
  });
  const lines = [...cardioLines(md), ...section(md, 'Notes').split('\n')];
  return [...sets, ...supersets, ...lines.map(line => line.trim()).filter(Boolean)];
}

/** The lines under the activities heading, however the coach spells it. */
function cardioLines(md: string): string[] {
  const lines = md.split('\n');
  const head = lines.findIndex(line => CARDIO_HEADING.test(line));
  if (head < 0) return [];
  const rest = lines.slice(head + 1);
  const end = rest.findIndex(line => line.startsWith('## '));
  return end < 0 ? rest : rest.slice(0, end);
}

/** Whether `after` lacks something `before` has, counting repeats. */
function loses(before: string, after: string): boolean {
  const left = logged(after);
  return logged(before).some(item => {
    const at = left.indexOf(item);
    if (at < 0) return true;
    left.splice(at, 1);
    return false;
  });
}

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
export async function planRestore(
  fs: DataFs,
  files: BackupFile[],
  leftovers: Leftover[] = [],
): Promise<RestorePlanResult> {
  const wanted = files.filter(f => isRestored(f.path));
  const path = clash(wanted);
  if (path !== null) return { ok: false, error: 'name_clash', path };
  const days = wanted.filter(f => DAY.test(f.path)).length;
  const plan: RestorePlan = { writes: [], removes: [], losing: [], replaced: 0, added: 0, days };
  const losing = new Set<string>();
  for (const file of wanted) {
    const now = await read(fs, file.path);
    if (now === file.text) continue;
    if (now === null) plan.added++;
    else {
      plan.replaced++;
      const date = DAY.exec(file.path)?.[1];
      if (date !== undefined && loses(now, file.text)) losing.add(date);
    }
    plan.writes.push(file);
  }
  // A name the disk may treat as one the backup has is the backup's file, so it is not removed.
  const kept = new Set(wanted.map(f => foldPath(f.path)));
  for (const { path: leftover, bundled } of leftovers) {
    if (kept.has(foldPath(leftover))) continue;
    const now = await read(fs, leftover);
    if (now === null) continue;
    plan.removes.push(leftover);
    // What the sample came with is not the person's; anything logged on top of it is.
    const date = DAY.exec(leftover)?.[1];
    if (date !== undefined && loses(now, bundled)) losing.add(date);
  }
  plan.losing = [...losing].sort();
  return { ok: true, plan };
}

async function write(fs: DataFs, path: string, text: string): Promise<void> {
  const dir = path.split('/').slice(0, -1).join('/');
  if (dir) await fs.mkdirp(dir);
  await fs.writeText(path, text);
}

/**
 * Writes the files, then removes the leftovers. Every file is read first, so a failure part way puts back what was
 * there and removes what was added.
 */
export async function applyRestore(fs: DataFs, writes: BackupFile[], removes: string[] = []): Promise<void> {
  const changes = [...writes, ...removes.map(path => ({ path, text: null }))];
  const before: (string | null)[] = [];
  for (const { path } of changes) before.push(await read(fs, path));
  let done = 0;
  try {
    for (const { path, text } of changes) {
      // Counted before the change: one that fails part way may still have changed the file.
      done++;
      if (text === null) await fs.remove(path);
      else await write(fs, path, text);
    }
  } catch (error) {
    let undone = true;
    for (let i = done - 1; i >= 0; i--) {
      const { path } = changes[i]!;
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
