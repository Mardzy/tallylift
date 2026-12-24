import * as React from 'react';
import { Channel, invoke } from '@tauri-apps/api/core';
import type { AndroidInstallApi, AndroidInstallErrorCode, DownloadProgress } from '../../../lib/releases';
import { syncBeforeInstall } from '../sync';
import { createAndroidUpdateStore, type AndroidUpdateStep, type AndroidUpdateStore } from './androidUpdateStore';

export type { AndroidUpdateStep };

export interface AndroidUpdate {
  /** False on the web, on desktop and on a phone without the plugin: those keep the other buttons. */
  available: boolean;
  step: AndroidUpdateStep;
  /** Bytes received and expected while downloading; `total` is 0 when unknown. */
  progress: { received: number; total: number };
  /** Why the last try stopped, or null. */
  error: AndroidInstallErrorCode | null;
  /** Download and install `version`. Ignored while one is running. */
  install: (version: string) => void;
  /** Open Android's "Install unknown apps" page for TallyLift. */
  openSettings: () => void;
}

/** True only inside the Android app: the update-install plugin is compiled in for Android only. */
export function androidUpdaterAvailable(
  w: { __TAURI_INTERNALS__?: unknown } = window as { __TAURI_INTERNALS__?: unknown },
  ua = navigator.userAgent,
): boolean {
  return w.__TAURI_INTERNALS__ !== undefined && /Android/.test(ua);
}

const PLUGIN = 'plugin:update-install|';

export const pluginApi: AndroidInstallApi = {
  canInstallUnknownApps: async () => (await invoke<{ allowed: boolean }>(`${PLUGIN}can_install_unknown_apps`)).allowed,
  download: async (url, version, onProgress) => {
    const channel = new Channel<DownloadProgress>();
    channel.onmessage = onProgress;
    await invoke(`${PLUGIN}download_update`, { url, version, onProgress: channel });
  },
  install: async onSyncing => {
    // Android may close the app once it takes over: get waiting changes to GitHub first (best effort, #527).
    await syncBeforeInstall(undefined, onSyncing);
    await invoke(`${PLUGIN}install_update`);
  },
  openSettings: async () => {
    await invoke(`${PLUGIN}open_install_settings`);
  },
};

/** The app's one store. Exported so tests can reset it. */
export const appAndroidUpdateStore = createAndroidUpdateStore(pluginApi);

/** State of the "Update now" button on Android. Runs only when tapped; survives leaving the screen. `store` is for tests. */
export function useAndroidUpdateState(store: AndroidUpdateStore = appAndroidUpdateStore): AndroidUpdate {
  // An error or `done` from an earlier visit is old news; a run that is still going keeps showing.
  React.useEffect(() => store.clearFinished(), [store]);
  const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
  return {
    available: androidUpdaterAvailable(),
    ...snapshot,
    install: store.start,
    openSettings: store.openSettings,
  };
}
