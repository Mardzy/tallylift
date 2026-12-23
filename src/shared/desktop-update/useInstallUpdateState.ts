import { useMutation } from '@tanstack/react-query';
import { installUpdate, InstallUpdateError, type InstallErrorCode, type UpdaterApi } from '../../../lib/releases';

export interface InstallUpdate {
  /** False on the web and on Android: those keep the "Open release page" link. */
  available: boolean;
  /** Download, verify, install and restart. Ignored while one is running. */
  install: () => void;
  installing: boolean;
  /** Why the last install failed, or null. */
  error: InstallErrorCode | null;
  /** True when the updater found nothing to install although the release list showed a newer version. */
  none: boolean;
}

/** True only inside the Mac app: the updater plugin is compiled in for macOS only (src-tauri/src/lib.rs). */
export function desktopUpdaterAvailable(
  w: { __TAURI_INTERNALS__?: unknown } = window as { __TAURI_INTERNALS__?: unknown },
  ua = navigator.userAgent,
): boolean {
  return w.__TAURI_INTERNALS__ !== undefined && /Macintosh|Mac OS X/.test(ua);
}

async function loadApi(): Promise<UpdaterApi> {
  const [{ check }, { relaunch }] = await Promise.all([
    import('@tauri-apps/plugin-updater'),
    import('@tauri-apps/plugin-process'),
  ]);
  return { check, relaunch };
}

/** State of the "Install and restart" button on the Mac app. Runs only when tapped. */
export function useInstallUpdateState(): InstallUpdate {
  const mutation = useMutation({ mutationFn: async () => installUpdate(await loadApi()) });
  const failure =
    mutation.error instanceof InstallUpdateError ? mutation.error.code : mutation.isError ? 'failed' : null;
  return {
    available: desktopUpdaterAvailable(),
    install: () => {
      if (!mutation.isPending) mutation.mutate();
    },
    installing: mutation.isPending,
    error: failure,
    none: mutation.data === 'none',
  };
}
