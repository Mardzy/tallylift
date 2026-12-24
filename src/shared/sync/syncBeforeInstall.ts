/* eslint-disable tallylift/state-in-state-hooks -- runs just before the install, outside any screen; a failed push never blocks the update (#527) */
// Lets the in-app update push waiting changes to GitHub first, without shared/ importing the data layer (#527).
type SyncRunner = () => Promise<unknown>;

let runner: SyncRunner | null = null;

/** Set by GitHub sync while it runs; null when sync is off or stopped. */
export function setSyncBeforeInstall(next: SyncRunner | null): void {
  runner = next;
}

/** How long the update waits for the push before it installs anyway. */
export const SYNC_BEFORE_INSTALL_MS = 15_000;

/**
 * Push whatever waits to go to GitHub, so a copy exists off the phone before Android replaces the app. Does nothing
 * when sync is off. Never throws and never waits longer than `timeoutMs`: a failed or slow push is not a reason to
 * block the update, because the changes (and the sync queue) stay on the device and go out after the restart.
 */
export async function syncBeforeInstall(timeoutMs = SYNC_BEFORE_INSTALL_MS): Promise<void> {
  const run = runner;
  if (!run) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>(resolve => {
    timer = setTimeout(resolve, timeoutMs);
  });
  await Promise.race([
    Promise.resolve()
      .then(run)
      .then(undefined, () => undefined),
    timeout,
  ]);
  clearTimeout(timer);
}
