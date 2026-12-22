// Where the data folder is kept and how to open it: the path in localStorage, the browser demo's files, and the file
// system for each kind of folder. Moved out of Shell.tsx; the keys are the ones it always used.
import type { DataFs } from '../../lib/store/fs-store';
import { memoryFs } from '../../lib/store/memory-fs';
import { githubFs, isGitHubDir } from '../data/github-sync';
import { sampleFiles } from '../data/sample';
import { tauriFs } from '../data/tauri-fs';

export const DATA_DIR_KEY = 'tallylift.dataDir';
/** The browser demo's files, so the sample data survives a reload (clear site data to reset). */
export const DEMO_KEY = 'tallylift.demoFiles';
/** The data folder's name while the app runs on the browser demo. */
export const BROWSER_DIR = '(browser demo, in memory)';

export const readDataDir = (): string | null => localStorage.getItem(DATA_DIR_KEY);

/** Remember the data folder, or forget it with null. */
export function writeDataDir(dir: string | null): void {
  if (dir === null) localStorage.removeItem(DATA_DIR_KEY);
  else localStorage.setItem(DATA_DIR_KEY, dir);
}

export const saveDemoFiles = (files: Record<string, string>): void =>
  localStorage.setItem(DEMO_KEY, JSON.stringify(files));
export const clearDemoFiles = (): void => localStorage.removeItem(DEMO_KEY);

/** Browser demo: sample data kept in localStorage, so it survives a reload. */
export function demoFs(): DataFs {
  const saved = JSON.parse(localStorage.getItem(DEMO_KEY) ?? 'null') as Record<string, string> | null;
  const fs = memoryFs(saved ?? sampleFiles);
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
