import * as React from 'react';
import { Channel, invoke } from '@tauri-apps/api/core';
import {
  AndroidInstallError,
  installAndroidUpdate,
  type AndroidInstallApi,
  type AndroidInstallErrorCode,
  type DownloadProgress,
} from '../../../lib/releases';

export type AndroidUpdateStep = 'idle' | 'downloading' | 'verifying' | 'installing';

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

const pluginApi: AndroidInstallApi = {
  canInstallUnknownApps: async () => (await invoke<{ allowed: boolean }>(`${PLUGIN}can_install_unknown_apps`)).allowed,
  download: async (url, version, onProgress) => {
    const channel = new Channel<DownloadProgress>();
    channel.onmessage = onProgress;
    await invoke(`${PLUGIN}download_update`, { url, version, onProgress: channel });
  },
  install: async () => {
    await invoke(`${PLUGIN}install_update`);
  },
  openSettings: async () => {
    await invoke(`${PLUGIN}open_install_settings`);
  },
};

/** State of the "Update now" button on Android. Runs only when tapped. `api` is for tests. */
export function useAndroidUpdateState(api: AndroidInstallApi = pluginApi): AndroidUpdate {
  const [step, setStep] = React.useState<AndroidUpdateStep>('idle');
  const [progress, setProgress] = React.useState({ received: 0, total: 0 });
  const [error, setError] = React.useState<AndroidInstallErrorCode | null>(null);
  const running = React.useRef(false);

  const install = React.useCallback(
    (version: string) => {
      if (running.current) return;
      running.current = true;
      setError(null);
      setProgress({ received: 0, total: 0 });
      setStep('downloading');
      const onProgress = (p: DownloadProgress) => {
        setProgress({ received: p.received, total: p.total });
        setStep(p.phase === 'downloading' ? 'downloading' : p.phase === 'verifying' ? 'verifying' : 'installing');
      };
      void installAndroidUpdate(api, version, onProgress)
        .catch((e: unknown) => setError(e instanceof AndroidInstallError ? e.code : 'failed'))
        .finally(() => {
          running.current = false;
          setStep('idle');
        });
    },
    [api],
  );

  const openSettings = React.useCallback(() => {
    void api.openSettings().catch(() => undefined);
  }, [api]);

  return { available: androidUpdaterAvailable(), step, progress, error, install, openSettings };
}
