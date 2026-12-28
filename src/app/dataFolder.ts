// Where the data folder is kept and how to open it: the path and the browser demo's files (in useDataFolderStore), and the file
// system for each kind of folder. Moved out of Shell.tsx; the keys are the ones it always used.
import type { DataFs } from '../../lib/store/fs-store';
import { memoryFs } from '../../lib/store/memory-fs';
import { githubFs, isGitHubDir } from '../data/github-sync';
import { sampleFiles } from '../data/sample';
import { tauriFs } from '../data/tauri-fs';
import {
  DATA_DIR_KEY,
  DEMO_KEY,
  takeWriteError,
  useDataFolderStore,
  type DataFolderState,
} from '../shared/storage/useDataFolderStore';

export { DATA_DIR_KEY, DEMO_KEY };

/** The data folder's name while the app runs on the browser demo. */
export const BROWSER_DIR = '(browser demo, in memory)';

/**
 * Change the store, and throw if the device refused to save it (full or blocked storage), as a plain write would. The
 * change is then taken back, so what the app holds is what the device holds.
 */
function setAndSave(change: Partial<DataFolderState>): void {
  const { dir, demoFiles } = useDataFolderStore.getState();
  takeWriteError();
  useDataFolderStore.setState(change);
  const error = takeWriteError();
  if (!error) return;
  useDataFolderStore.setState({ dir, demoFiles });
  takeWriteError();
  throw error;
}

export const readDataDir = (): string | null => useDataFolderStore.getState().dir;

/** Remember the data folder, or forget it with null. */
export function writeDataDir(dir: string | null): void {
  setAndSave({ dir });
}

export function saveDemoFiles(files: Record<string, string>): void {
  setAndSave({ demoFiles: { ...files } });
}
export function clearDemoFiles(): void {
  setAndSave({ demoFiles: null });
}

/** Browser demo: sample data kept in localStorage, so it survives a reload. */
export function demoFs(): DataFs {
  const fs = memoryFs({ ...(useDataFolderStore.getState().demoFiles ?? sampleFiles) });
  const write = fs.writeText;
  fs.writeText = async (p, text) => {
    await write(p, text);
    saveDemoFiles(fs.files);
  };
  const remove = fs.remove;
  fs.remove = async p => {
    await remove(p);
    saveDemoFiles(fs.files);
  };
  return fs;
}

/** The browser demo's own files, without the sample data under them: where a backup restored on first run goes. */
export function restoredDemoFs(): DataFs {
  const fs = memoryFs({ ...(useDataFolderStore.getState().demoFiles ?? {}) });
  const write = fs.writeText;
  fs.writeText = async (p, text) => {
    await write(p, text);
    saveDemoFiles(fs.files);
  };
  const remove = fs.remove;
  fs.remove = async p => {
    await remove(p);
    saveDemoFiles(fs.files);
  };
  return fs;
}

/** The file system for a data folder; null when it can't be opened (a GitHub folder whose token was removed). */
export function fsFor(dir: string, onPulled: () => void): DataFs | null {
  if (isGitHubDir(dir)) return githubFs(onPulled);
  return dir === BROWSER_DIR ? demoFs() : tauriFs(dir);
}

/**
 * Whether the folder holds the bundled sample data: the browser demo, or the app's own folder, started with "Try with
 * sample data" (which leaves no first-run kind; the wizard and the empty start set one).
 */
export function isSampleData({
  dir,
  firstRun,
  appDir,
}: {
  dir: string | null;
  firstRun: string | null;
  /** The app's own data folder on a device, or null in the browser and while it is not yet known. */
  appDir: string | null;
}): boolean {
  if (dir === null || firstRun !== null) return false;
  return dir === BROWSER_DIR || (appDir !== null && dir === appDir);
}
