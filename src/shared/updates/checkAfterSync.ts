/* eslint-disable tallylift/state-in-state-hooks -- runs after a sync, outside any screen: a failed check becomes no news, never an error (#529) */
import { checkDue, checkForUpdate, type UpdateResult } from '../../../lib/releases';
import { APP_VERSION } from '../version';
import { setUpdateState, useUpdateStore } from './useUpdateStore';

/** Keep what a check found: a newer release is shown on More, "current" clears it. */
export function recordUpdateResult(result: UpdateResult): void {
  setUpdateState({
    available: result.status === 'available' ? { version: result.version, url: result.url } : null,
  });
}

/**
 * Called when a sync run has finished. Looks for a new release once per 24 hours, only after a sync that reached
 * GitHub (so never offline) and only while the Settings switch is on. Never throws and never waits for anything the
 * sync cares about: a failed or rate-limited check just means no news, and is not tried again for 24 hours.
 */
export async function checkAfterSync(
  synced: { ok: boolean },
  options: { fetchFn?: typeof fetch; now?: () => Date } = {},
): Promise<void> {
  try {
    if (!synced.ok) return;
    const { checkOnSync, lastAttemptAt } = useUpdateStore.getState();
    const now = (options.now ?? (() => new Date()))();
    if (!checkOnSync || !checkDue(lastAttemptAt, now)) return;
    setUpdateState({ lastAttemptAt: now.toISOString() });
    recordUpdateResult(await checkForUpdate(APP_VERSION, options.fetchFn));
  } catch {
    // No news is not an error: the sync result stands, and the person can still check by hand in About.
  }
}
