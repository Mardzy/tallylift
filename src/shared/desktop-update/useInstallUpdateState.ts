import { useMutation, useQuery } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';
import { installUpdate, InstallUpdateError, type InstallErrorCode, type UpdaterApi } from '../../../lib/releases';

export interface InstallUpdate {
  /** False on the web, on Android and in a Linux .deb or .rpm install: those keep the "Open release page" link. */
  available: boolean;
  /** Download, verify, install and restart. Ignored while one is running. */
  install: () => void;
  installing: boolean;
  /** Why the last install failed, or null. */
  error: InstallErrorCode | null;
  /** True when the updater found nothing to install although the release list showed a newer version. */
  none: boolean;
}

const DESKTOP_UA = /Macintosh|Mac OS X|Windows NT|Linux x86_64|X11/;

/** True inside the macOS, Windows and Linux app (never Android, never the web). On Linux it also needs `linuxCanSelfUpdate`. */
export function desktopUpdaterAvailable(
  w: { __TAURI_INTERNALS__?: unknown } = window as { __TAURI_INTERNALS__?: unknown },
  ua = navigator.userAgent,
): boolean {
  return w.__TAURI_INTERNALS__ !== undefined && !/Android/.test(ua) && DESKTOP_UA.test(ua);
}

/** Linux only: a .deb or .rpm install belongs to the package manager and cannot replace itself; only the AppImage can. */
export const isLinux = (ua = navigator.userAgent): boolean => /Linux|X11/.test(ua) && !/Android/.test(ua);

async function loadApi(): Promise<UpdaterApi> {
  const [{ check }, { relaunch }] = await Promise.all([
    import('@tauri-apps/plugin-updater'),
    import('@tauri-apps/plugin-process'),
  ]);
  return { check, relaunch };
}

/** State of the "Install and restart" button on the desktop app (Mac, Windows, Linux AppImage). Runs only when tapped. */
export function useInstallUpdateState(): InstallUpdate {
  const supported = desktopUpdaterAvailable();
  // Asked of the app itself (src-tauri/src/lib.rs `can_self_update`), only on Linux: macOS and Windows always can.
  const linux = useQuery({
    queryKey: ['can-self-update'],
    queryFn: () => invoke<boolean>('can_self_update'),
    enabled: supported && isLinux(),
    staleTime: Infinity,
    retry: false,
  });
  const mutation = useMutation({ mutationFn: async () => installUpdate(await loadApi()) });
  const failure =
    mutation.error instanceof InstallUpdateError ? mutation.error.code : mutation.isError ? 'failed' : null;
  return {
    available: supported && (!isLinux() || linux.data === true),
    install: () => {
      if (!mutation.isPending) mutation.mutate();
    },
    installing: mutation.isPending,
    error: failure,
    none: mutation.data === 'none',
  };
}
