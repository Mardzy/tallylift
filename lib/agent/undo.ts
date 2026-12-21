// The AI coach's undo journal (#120): every write the agent applies is recorded from its command's `wrote`
// (lib/commands), and Undo puts the old text back, but only over the exact text the agent wrote.
import type { FileChange, FailureCode } from '../commands/index.ts';
import type { DataFs } from '../store/fs-store.ts';

export type RevertOutcome = { ok: true } | { ok: false; code: Extract<FailureCode, 'stale'>; path: string };
export type UndoOutcome =
  { ok: true; files: string[] } | { ok: false; code: Extract<FailureCode, 'stale' | 'not_found'>; path?: string };

/**
 * One change per file across several writes (a proposal of many sets to one day): its text before the first and
 * after the last, in the order files were first touched. A file that ends as it began is dropped.
 */
export function mergeChanges(changes: FileChange[]): FileChange[] {
  const byPath = new Map<string, FileChange>();
  for (const change of changes) {
    const seen = byPath.get(change.path);
    if (seen) seen.after = change.after;
    else byPath.set(change.path, { ...change });
  }
  return [...byPath.values()].filter(c => c.before !== c.after);
}

const parentOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')));
const textOf = async (fs: DataFs, path: string) => ((await fs.exists(path)) ? fs.readText(path) : null);

/**
 * Put every file in `changes` back to its text before the first change (mergeChanges). Checks first and writes nothing
 * (`stale`) if any file no longer holds exactly its `after` text: someone changed it since, and their change wins.
 * A file that was removed (a deleted split, a day left empty) is written back, its folder created first, as the
 * store's `restoreSplit` does. A file that was created is removed. Its folder stays, possibly empty: `DataFs` can't
 * remove folders, and an empty folder is harmless (every reader lists it as empty, and git doesn't track it).
 */
export async function revert(fs: DataFs, changes: FileChange[]): Promise<RevertOutcome> {
  const merged = mergeChanges(changes);
  for (const change of merged) {
    if ((await textOf(fs, change.path)) !== change.after) return { ok: false, code: 'stale', path: change.path };
  }
  for (const change of merged) {
    if (change.before === null) {
      await fs.remove(change.path);
    } else {
      const dir = parentOf(change.path);
      if (dir) await fs.mkdirp(dir);
      await fs.writeText(change.path, change.before);
    }
  }
  return { ok: true };
}

export interface UndoJournal {
  /** Note an applied write; returns the action's id, or null when nothing changed (nothing to undo). */
  record(changes: FileChange[]): string | null;
  /** Revert an action once. `not_found` for an unknown or already undone id; `stale` leaves it undoable. */
  undo(id: string): Promise<UndoOutcome>;
}

export function createUndoJournal(fs: DataFs): UndoJournal {
  const actions = new Map<string, FileChange[]>();
  let next = 1;
  return {
    record: changes => {
      const merged = mergeChanges(changes);
      if (merged.length === 0) return null;
      const id = `a${next++}`;
      actions.set(id, merged);
      return id;
    },
    undo: async id => {
      const changes = actions.get(id);
      if (!changes) return { ok: false, code: 'not_found' };
      const outcome = await revert(fs, changes);
      if (!outcome.ok) return outcome;
      actions.delete(id);
      return { ok: true, files: changes.map(c => c.path) };
    },
  };
}
