import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { invalidateAll } from '../../data/hooks';
import { disconnect, isGitHubDir, isRepoPublic, useGitHubConfigStore, useSync } from '../../data/github-sync';
import { replaceRoute } from '../../shared/forms';
import { useSettingsStore } from '../../shared/settings';
import { strings } from './strings';
import { useSyncCopiesState } from './useSyncCopiesState';
import { conflictRows, copyRows, syncStatus, type ConflictRow, type CopyRow, type SyncStatus } from './syncStatus';

export interface SyncOptions {
  /** The data folder: sync is connected when it is a GitHub one. */
  dir: string;
  /** Forget the data folder and go back to the welcome screen. */
  changeFolder: () => void;
  /** Where Back goes, or null when the shell shows none (from 1024 px sync is a sidebar item). */
  back: string | null;
}

export interface SyncScreenState {
  /** False when sync is not set up: the screen leaves for home. */
  connected: boolean;
  back: string | null;
  /** "owner/repo · branch", or null before the sync is running. */
  repo: string | null;
  status: SyncStatus | null;
  conflicts: ConflictRow[];
  copies: CopyRow[];
  /** GitHub says the repository is public: the screen warns. False until it answers, and when it can't be reached. */
  publicRepo: boolean;
  /** A sync is running. */
  busy: boolean;
  /** The last choice that did not work, as a sentence, or null. */
  failure: string | null;
  confirming: boolean;
  /** Changes waiting to sync, for the Disconnect question. */
  pending: number;
  mirrored: boolean;
  syncNow: () => void;
  keep: (path: string, side: 'mine' | 'theirs') => void;
  putBack: (file: string) => void;
  deleteCopy: (file: string) => void;
  askDisconnect: () => void;
  cancelDisconnect: () => void;
  confirmDisconnect: () => void;
}

const HOME = '#/today';

/** Without sync (a link typed by hand, or after Disconnect) there is nothing to show: go home. */
function useHomeUnlessConnected(connected: boolean) {
  React.useEffect(() => {
    if (!connected) replaceRoute(HOME);
  }, [connected]);
}

/** Read everything on screen again: after the files changed outside the store's own writes. */
function useRefreshData() {
  const client = useQueryClient();
  return React.useCallback(() => void invalidateAll(client), [client]);
}

/** Ask GitHub whether the repository is still public (it can change on GitHub any time): on open, and again after a data refresh. */
function useRepoIsPublic(config: ReturnType<typeof useGitHubConfigStore.getState>['config']): boolean {
  const query = useQuery({
    queryKey: ['github-repo-public', config?.owner, config?.repo],
    queryFn: () => isRepoPublic(config!),
    enabled: Boolean(config?.token),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return query.data === true;
}

/** The GitHub sync screen's state: the sync's status, its choices, set-aside copies and Disconnect. */
export function useSyncState({ dir, changeFolder, back }: SyncOptions): SyncScreenState {
  const refresh = useRefreshData();
  const sync = useSync();
  const config = useGitHubConfigStore(s => s.config);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const connected = isGitHubDir(dir);
  const [busy, setBusy] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);
  useHomeUnlessConnected(connected);
  const fs = sync?.fs;
  const state = sync?.state ?? null;
  const { copies, refresh: refreshCopies } = useSyncCopiesState(fs, state);
  const attempt = React.useCallback(
    async (work: () => Promise<void>) => {
      setFailure(null);
      try {
        await work();
      } catch {
        setFailure(strings.failed);
      }
      await refreshCopies();
    },
    [refreshCopies],
  );
  const syncNow = React.useCallback(async () => {
    if (!fs) return;
    setBusy(true);
    setFailure(null);
    await fs.sync().then(
      result => void (result.ok && result.pulled && refresh()),
      () => setFailure(strings.syncFailed),
    );
    setBusy(false);
  }, [fs, refresh]);
  const keep = React.useCallback(
    (path: string, side: 'mine' | 'theirs') =>
      void attempt(async () => {
        await fs?.resolve(path, side);
        refresh();
        if (side === 'mine') await syncNow();
      }),
    [attempt, fs, refresh, syncNow],
  );
  const putBack = React.useCallback(
    (file: string) =>
      void attempt(async () => {
        await fs?.restoreCopy(file);
        refresh();
      }),
    [attempt, fs, refresh],
  );
  const deleteCopy = React.useCallback((file: string) => void attempt(async () => fs?.deleteCopy(file)), [attempt, fs]);
  const confirmDisconnect = React.useCallback(() => {
    setConfirming(false);
    setFailure(null);
    // Stay on the screen when the secret store can't delete the token, so the person can try again.
    disconnect().then(changeFolder, () => setFailure(strings.failed));
  }, [changeFolder]);
  return {
    connected,
    back,
    repo: config ? strings.repo(config) : null,
    status: state ? syncStatus(state, busy) : null,
    conflicts: state ? conflictRows(state) : [],
    copies: copyRows(copies),
    publicRepo: useRepoIsPublic(config),
    busy,
    failure,
    confirming,
    pending: state ? Object.keys(state.pending).length : 0,
    mirrored,
    syncNow: () => void syncNow(),
    keep,
    putBack,
    deleteCopy,
    askDisconnect: () => setConfirming(true),
    cancelDisconnect: () => setConfirming(false),
    confirmDisconnect,
  };
}
