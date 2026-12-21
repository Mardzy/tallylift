// A DataFs that notes every file written or removed while a journal is open, with its text before and after.
// Commands fill `wrote` from this, so no command has to report its own writes.
import type { DataFs } from '../store/fs-store.ts';

/** One file a command changed. `null` before: the file was created; `null` after: it was removed. */
export interface FileChange {
  path: string;
  before: string | null;
  after: string | null;
}

export interface RecordingFs extends DataFs {
  /** Start noting changes (a previous journal is dropped). */
  begin(): void;
  /** Stop noting and return the files that changed, in the order they were first touched. */
  end(): FileChange[];
}

export function recordingFs(fs: DataFs): RecordingFs {
  let journal: Map<string, FileChange> | null = null;
  const textOf = async (path: string) => ((await fs.exists(path)) ? fs.readText(path) : null);
  /** Read the before text once per file, run the change, then note the after text. */
  const note = async (path: string, change: () => Promise<void>, after: string | null) => {
    const open = journal;
    if (open && !open.has(path)) open.set(path, { path, before: await textOf(path), after: null });
    await change();
    const entry = open?.get(path);
    if (entry) entry.after = after;
  };
  return {
    readText: path => fs.readText(path),
    list: dir => fs.list(dir),
    exists: path => fs.exists(path),
    mkdirp: dir => fs.mkdirp(dir),
    writeText: (path, text) => note(path, () => fs.writeText(path, text), text),
    remove: path => note(path, () => fs.remove(path), null),
    begin: () => void (journal = new Map()),
    end: () => {
      const changes = [...(journal?.values() ?? [])].filter(c => c.before !== c.after);
      journal = null;
      return changes;
    },
  };
}
