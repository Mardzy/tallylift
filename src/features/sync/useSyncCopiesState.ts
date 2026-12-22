import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { SavedCopy } from '../../../lib/store/synced-fs';
import type { SyncState } from '../../shared/sync';

type SyncFs = { copies: () => Promise<SavedCopy[]> };

/** This device's versions that GitHub's replaced, read again after every sync or choice. */
export function useSyncCopiesState(fs: SyncFs | undefined, state: SyncState | null) {
  const client = useQueryClient();
  const query = useQuery<SavedCopy[]>({
    queryKey: ['sync', 'copies', state?.lastSync ?? null, Object.keys(state?.conflicts ?? {}).join('|')],
    enabled: fs !== undefined,
    queryFn: () => fs!.copies(),
  });
  const refresh = React.useCallback(() => client.invalidateQueries({ queryKey: ['sync', 'copies'] }), [client]);
  return { copies: query.data ?? [], refresh };
}
