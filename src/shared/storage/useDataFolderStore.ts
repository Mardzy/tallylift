// Which data folder is open and the browser demo's files, kept on the device in one persisted store (#399).
// The saved format is the one the app has always used, so saved folders and demo data load as they were and the e2e
// specs that seed or read them still can: the folder path is a bare string under `tallylift.dataDir`, the demo's files a
// bare JSON object under `tallylift.demoFiles`. Hence a storage of its own, not zustand's `{ state, version }` wrapper.
import { create } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';

export const DATA_DIR_KEY = 'tallylift.dataDir';
/** The browser demo's files, so the sample data survives a reload (clear site data to reset). */
export const DEMO_KEY = 'tallylift.demoFiles';

export interface DataFolderState {
  /** The open data folder: a path, a `github:` folder, the browser demo's name; null when none is chosen. */
  dir: string | null;
  /** The browser demo's files by path; null for the bundled sample data. */
  demoFiles: Record<string, string> | null;
}

/** A saved demo value of the wrong shape, or corrupt, reads as the bundled sample data. */
export function toDemoFiles(raw: string | null): Record<string, string> | null {
  if (raw === null) return null;
  // eslint-disable-next-line tallylift/state-in-state-hooks -- a bad saved value must not stop the app opening; this file is the storage plumbing, not a screen
  try {
    const value = JSON.parse(raw) as unknown;
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, string>)
      : null;
  } catch {
    return null;
  }
}

/** What this tab last read or wrote under each key, so a change to one value never rewrites the other key. */
const seen: Record<string, string | null> = {};
let writeError: unknown = null;

function setOrRemove(key: string, value: string | null): void {
  if (seen[key] === value) return;
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  seen[key] = value;
}

/**
 * The error of the last failed write (a full or blocked localStorage), once. zustand's `persist` swallows what its
 * storage throws, so callers that must tell the person (the demo's file writes) take it right after `setState`.
 */
export function takeWriteError(): unknown {
  const error = writeError;
  writeError = null;
  return error;
}

const storage: PersistStorage<DataFolderState> = {
  getItem: () => {
    seen[DATA_DIR_KEY] = localStorage.getItem(DATA_DIR_KEY);
    seen[DEMO_KEY] = localStorage.getItem(DEMO_KEY);
    return { state: { dir: seen[DATA_DIR_KEY], demoFiles: toDemoFiles(seen[DEMO_KEY]) }, version: 0 };
  },
  setItem: (_name, { state }) => {
    // eslint-disable-next-line tallylift/state-in-state-hooks -- the storage layer, not a screen: a failed write is kept for takeWriteError
    try {
      setOrRemove(DATA_DIR_KEY, state.dir);
      setOrRemove(DEMO_KEY, state.demoFiles === null ? null : JSON.stringify(state.demoFiles));
    } catch (error) {
      writeError = error;
    }
  },
  removeItem: () => {
    seen[DATA_DIR_KEY] = null;
    seen[DEMO_KEY] = null;
    localStorage.removeItem(DATA_DIR_KEY);
    localStorage.removeItem(DEMO_KEY);
  },
};

export const useDataFolderStore = create<DataFolderState>()(
  persist<DataFolderState>(() => ({ dir: null, demoFiles: null }), { name: 'tallylift.dataFolder', storage }),
);
