import {
  AndroidInstallError,
  installAndroidUpdate,
  type AndroidInstallApi,
  type AndroidInstallErrorCode,
  type DownloadProgress,
} from '../../../lib/releases';

/** `done`: Android accepted the install and the app is still running. */
export type AndroidUpdateStep = 'idle' | 'downloading' | 'verifying' | 'syncing' | 'installing' | 'done';

export interface AndroidUpdateSnapshot {
  step: AndroidUpdateStep;
  /** Bytes received and expected while downloading; `total` is 0 when unknown. */
  progress: { received: number; total: number };
  /** Why the last try stopped, or null. */
  error: AndroidInstallErrorCode | null;
}

export interface AndroidUpdateStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => AndroidUpdateSnapshot;
  /** Download and install `version`. Ignored while one is running. */
  start: (version: string) => void;
  openSettings: () => void;
  /** Forget a finished run's error or `done`, so an old message is not shown on a later visit. Ignored while one runs. */
  clearFinished: () => void;
  /** Back to idle. For tests. */
  reset: () => void;
}

const IDLE: AndroidUpdateSnapshot = { step: 'idle', progress: { received: 0, total: 0 }, error: null };

/**
 * The one running update, outside React. The native side keeps downloading when the user leaves About, so the state
 * must outlive the screen: coming back shows the same progress instead of an idle button that would answer ERR_BUSY.
 * Holds no data-folder content (rule 8).
 */
export function createAndroidUpdateStore(api: AndroidInstallApi): AndroidUpdateStore {
  let snapshot = IDLE;
  const listeners = new Set<() => void>();
  const set = (next: AndroidUpdateSnapshot) => {
    snapshot = next;
    listeners.forEach(l => l());
  };
  let run = 0;
  const onProgress = (p: DownloadProgress, mine: number) => {
    // A message that arrives after its run ended, or from an older run, must not bring a finished state back to life.
    if (mine !== run || !running()) return;
    set({
      ...snapshot,
      step:
        p.phase === 'downloading'
          ? 'downloading'
          : p.phase === 'verifying'
            ? 'verifying'
            : p.phase === 'syncing'
              ? 'syncing'
              : 'installing',
      progress: p.phase === 'ready' ? snapshot.progress : { received: p.received, total: p.total },
    });
  };
  const running = () => snapshot.step !== 'idle' && snapshot.step !== 'done';
  return {
    subscribe: listener => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    start: version => {
      if (running()) return;
      const mine = ++run;
      set({ step: 'downloading', progress: { received: 0, total: 0 }, error: null });
      installAndroidUpdate(api, version, p => onProgress(p, mine)).then(
        () => mine === run && set({ ...IDLE, step: 'done' }),
        (e: unknown) => mine === run && set({ ...IDLE, error: e instanceof AndroidInstallError ? e.code : 'failed' }),
      );
    },
    clearFinished: () => {
      if (!running() && snapshot !== IDLE) set(IDLE);
    },
    reset: () => {
      run++;
      set(IDLE);
    },
    openSettings: () => void api.openSettings().catch(() => undefined),
  };
}
