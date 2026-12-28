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
      .some(({ state }) => state.error instanceof DataFileError || (!!state.error && state.data !== undefined)),
  );
}

/**
 * Whether the data folder can be read: it needs `.coach.json` naming the athlete, which every screen reads first. Only a
 * folder that never opened takes the screen's place: a later check that fails (the window regaining focus, a sync) is a
 * warning, so what is typed on the open screen stays.
 */
export function useFolderCheckState(): FolderCheckState {
  const fs = useStoreContext(s => s.fs);
  const store = useStoreContext(s => s.store);
  const changeFolder = useStoreContext(s => s.changeFolder);
  const client = useQueryClient();
  const check = useQuery({
    queryKey: ['data', 'folder'],
    queryFn: async () => {
      if (!fs || !store) throw new Error('no data folder is open');
      if (!(await fs.exists('.coach.json'))) {
        // An answer, not an error, until the folder has opened: a re-read of an error with no data starts over as
        // pending, and the screens would show for a moment. Once opened, an error keeps what was read.
        if (client.getQueryData(['data', 'folder']) === true) throw new Error('the .coach.json file is gone');
        return 'notCoach' as const;
      }
      await store.defaultAthlete();
      return true;
    },
  });
  const readFailed = useReadFailed();
  const opened = check.data === true;
  let problem: string | null = null;
  if (!opened && check.error) problem = strings.folder.unreadable(check.error.message);
  else if (check.data === 'notCoach') problem = strings.folder.notCoach;
  return { problem, readFailed: readFailed || (opened && check.isError), changeFolder: useEventCallback(changeFolder) };
}
