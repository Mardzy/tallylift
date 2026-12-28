import { useEventCallback } from '@fluentui/react-components';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { exerciseNames as exercises } from '../../lib/exercise-catalog';
import { exportZip } from '../../lib/export-zip';
import { createFsStore } from '../../lib/store/fs-store';
import type { ExerciseNames } from '../../lib/types';
import { isAppDataDir } from '../data/appDataDir';
import { saveExportFile, type ExportResult } from '../data/save-export';
import { invalidateAll, invalidateForPath } from '../data/hooks';
import { sampleFiles } from '../data/sample';
import { storeSource } from '../data/source';
import { setFirstRun, useOnboardingStore } from '../shared/onboarding';
import { fsFor, readDataDir, writeDataDir } from './dataFolder';
import { watchWrites } from './watchWrites';

/**
 * The data folder and the store over it, and what keeps the queries honest: a write invalidates the queries that read
 * the file, a completed GitHub sync and the window regaining focus invalidate all of them.
 */
export function useStoreProviderState() {
  const client = useQueryClient();
  const [dir, setDirState] = React.useState<string | null>(readDataDir);
  const onPulled = useEventCallback(() => {
    void invalidateAll(client);
  });
  const onWrite = useEventCallback((path: string) => void invalidateForPath(client, path));

  /** The folder's files, telling the queries about every write. The AI coach writes through this too. */
  const fs = React.useMemo(() => {
    const raw = dir ? fsFor(dir, onPulled) : null;
    return raw ? watchWrites(raw, onWrite) : null;
  }, [dir, onPulled, onWrite]);
  const store = React.useMemo(() => (fs ? createFsStore(fs, exercises as ExerciseNames) : null), [fs]);
  const source = React.useMemo(() => (store ? storeSource(store) : null), [store]);

  React.useEffect(() => {
    const onFocus = () => void invalidateAll(client);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [client]);

  /** Open another data folder (or none, with null): the cache belongs to the old one, so it goes. */
  const setDir = useEventCallback((next: string | null) => {
    writeDataDir(next);
    void client.cancelQueries();
    client.clear();
    setDirState(next);
  });
  const changeFolder = useEventCallback(() => setDir(null));

  /** Put the sample files back as they were: overwrite each, and remove the log and program files added since. */
  const resetSampleData = useEventCallback(async () => {
    if (!fs) throw new Error('no data folder is open');
    const folders = new Set<string>();
    for (const [path, text] of Object.entries(sampleFiles)) {
      const folder = path.split('/').slice(0, -1).join('/');
      if (folder) {
        await fs.mkdirp(folder);
        folders.add(folder);
      }
      await fs.writeText(path, text);
    }
    for (const folder of folders) {
      for (const name of await fs.list(folder)) {
        const path = `${folder}/${name}`;
        if (name.endsWith('.md') && !(path in sampleFiles)) await fs.remove(path);
      }
    }
    void invalidateAll(client);
  });

  /** Zip the data folder's files and let the person save it; null when they cancel the save screen. */
  const exportData = useEventCallback(async (): Promise<ExportResult | null> => {
    if (!fs || !dir) throw new Error('no data folder is open');
    const { name, bytes, skipped } = await exportZip(fs, new Date(), { appFolder: await isAppDataDir(dir) });
    return (await saveExportFile(name, bytes)) ? { name, skipped } : null;
  });

  const restoreTarget = useEventCallback(() => {
    if (!fs) throw new Error('no data folder is open');
    return fs;
  });

  /** A restored backup is the person's own data, so a sample folder stops counting as one. */
  const restored = useEventCallback(async () => {
    if (useOnboardingStore.getState().firstRun === null) setFirstRun('empty');
    await invalidateAll(client);
  });

  /** What More's screens can do with the data folder. Every function is stable. */
  const folderActions = React.useMemo(
    () => ({ changeFolder, resetSampleData, exportData, restoreTarget, restored }),
    [changeFolder, resetSampleData, exportData, restoreTarget, restored],
  );

  return { dir, fs, store, source, onPulled, setDir, changeFolder, resetSampleData, exportData, folderActions };
}

export type StoreProviderState = ReturnType<typeof useStoreProviderState>;
