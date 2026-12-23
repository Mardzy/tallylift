import * as React from 'react';
import { disconnect, isGitHubDir, useGitHubConfigStore, useSync } from '../../data/github-sync';
import { useSettingsStore } from '../../shared/settings';
import { strings } from './strings';
import { useSyncCopiesState } from './useSyncCopiesState';
import { conflictRows, copyRows, syncStatus, type ConflictRow, type CopyRow, type SyncStatus } from './syncStatus';

export interface SyncOptions {
  /** The data folder: sync is connected when it is a GitHub one. */
  dir: string;
  /** Call after a write that changed the data, so screens read it again. */
  onChanged: () => void;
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

/** The GitHub sync screen's state: the sync's status, its choices, set-aside copies and Disconnect. */
export function useSyncState({ dir, onChanged, changeFolder, back }: SyncOptions): SyncScreenState {
  const sync = useSync();
  const config = useGitHubConfigStore(s => s.config);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const connected = isGitHubDir(dir);
  const [busy, setBusy] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);
  // Without sync (a link typed by hand, or after Disconnect) there is nothing to show: go home.
  React.useEffect(() => {
    if (!connected) location.replace(HOME);
  }, [connected]);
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
      result => result.ok && result.pulled && onChanged(),
      () => setFailure(strings.syncFailed),
    );
    setBusy(false);
  }, [fs, onChanged]);
  const keep = React.useCallback(
    (path: string, side: 'mine' | 'theirs') =>
      void attempt(async () => {
        await fs?.resolve(path, side);
        onChanged();
        if (side === 'mine') await syncNow();
      }),
    [attempt, fs, onChanged, syncNow],
  );
  const putBack = React.useCallback(
    (file: string) =>
      void attempt(async () => {
        await fs?.restoreCopy(file);
        onChanged();
      }),
    [attempt, fs, onChanged],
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
