import { useEventCallback } from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { DataFileError } from '../../data/tauri-fs';
import { useStoreContext } from '../storeContext';
import { strings } from './strings';

export interface FolderCheckState {
  /** Why the folder can't be opened at all, or null when it can (or is still being checked). */
  problem: string | null;
  /** A file on the open screen couldn't be read: the screen says why, and the shell offers another folder. */
  readFailed: boolean;
  changeFolder: () => void;
}

/**
 * Whether some data query on screen failed on a file. Other errors (a day with no log yet) are the screen's own to
 * show or to treat as empty.
 */
function useReadFailed(): boolean {
  const client = useQueryClient();
  const subscribe = React.useCallback((notify: () => void) => client.getQueryCache().subscribe(notify), [client]);
  return React.useSyncExternalStore(subscribe, () =>
    client
      .getQueryCache()
      .findAll({ queryKey: ['data'], type: 'active' })
      .some(query => query.state.error instanceof DataFileError),
  );
}

/** Whether the data folder can be read: it needs `.coach.json` naming the athlete, which every screen reads first. */
export function useFolderCheckState(): FolderCheckState {
  const fs = useStoreContext(s => s.fs);
  const store = useStoreContext(s => s.store);
  const changeFolder = useStoreContext(s => s.changeFolder);
  const check = useQuery({
    queryKey: ['data', 'folder'],
    queryFn: async () => {
      if (!fs || !store) throw new Error('no data folder is open');
      if (!(await fs.exists('.coach.json'))) return strings.folder.notCoach;
      await store.defaultAthlete();
      return null;
    },
  });
  const reason = check.error ? strings.folder.unreadable(check.error.message) : (check.data ?? null);
  const readFailed = useReadFailed();
  return { problem: reason, readFailed, changeFolder: useEventCallback(changeFolder) };
}
