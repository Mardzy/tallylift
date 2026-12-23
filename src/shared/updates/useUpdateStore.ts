/* eslint-disable tallylift/no-new-store -- the update check's own settings (#529); not data-folder content */
// Whether the app looks for a new release when it syncs, when it last tried, and the newer release it found.
// Saved on the device. Nothing here is sent anywhere.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { compareVersions } from '../../../lib/releases';
import { APP_VERSION } from '../version';

export interface UpdateState {
  /** Look for a new release after a GitHub sync. On unless the person turns it off in Settings. */
  checkOnSync: boolean;
  /** When a check was last tried (ISO time), whatever came of it; null before the first. */
  lastAttemptAt: string | null;
  /** The newer release the last good check saw, or null. */
  available: { version: string; url: string } | null;
}

export const UPDATE_KEY = 'tallylift.updates';

/** A release newer than the installed app. A saved one that the app has since caught up with is not news. */
export function isNewer(version: string, installed: string = APP_VERSION): boolean {
  return (compareVersions(version, installed) ?? 0) > 0;
}

/** Any saved shape (or none) to valid state; unknown or missing values fall back to the defaults. */
export function toUpdateState(saved: unknown): UpdateState {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Partial<Record<keyof UpdateState, unknown>>;
  const a = s.available as Partial<Record<'version' | 'url', unknown>> | null | undefined;
  return {
    checkOnSync: s.checkOnSync !== false,
    lastAttemptAt: typeof s.lastAttemptAt === 'string' ? s.lastAttemptAt : null,
    available:
      a && typeof a.version === 'string' && typeof a.url === 'string' && isNewer(a.version)
        ? { version: a.version, url: a.url }
        : null,
  };
}

export const useUpdateStore = create<UpdateState>()(
  persist(() => toUpdateState(null), {
    name: UPDATE_KEY,
    version: 1,
    merge: (saved, current) => ({ ...current, ...toUpdateState(saved) }),
  }),
);

export function setUpdateState(patch: Partial<UpdateState>): void {
  useUpdateStore.setState(patch);
}
