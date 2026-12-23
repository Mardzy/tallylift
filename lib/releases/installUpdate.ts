/**
 * Why installing failed. A code, never a sentence: the screen words it. `restart`: the update is installed but the
 * app could not restart itself.
 */
export type InstallErrorCode = 'offline' | 'failed' | 'restart';

export class InstallUpdateError extends Error {
  constructor(readonly code: InstallErrorCode) {
    super(code);
  }
}

/** The slice of the Tauri updater and process plugins this uses, so tests can stand in for them. */
export interface UpdaterApi {
  check: () => Promise<{ version: string; downloadAndInstall: () => Promise<void> } | null>;
  relaunch: () => Promise<void>;
}

/** What happened when nothing went wrong: `none` means the updater found no newer signed build to install, or the manifest is not published yet. */
export type InstallOutcome = 'installed' | 'none';

/**
 * Ask the app's own updater for a newer signed build, install it and restart. The plugin checks the signature against
 * the public key in tauri.macos.conf.json and installs nothing that fails. Throws `InstallUpdateError`: `offline` or
 * `failed` leave the app as it was; `restart` means the update is installed and only the restart failed.
 */
export async function installUpdate(api: UpdaterApi): Promise<InstallOutcome> {
  try {
    const update = await api.check();
    if (!update) return 'none';
    await update.downloadAndInstall();
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    // The plugin's `ReleaseNotFound` ("Could not fetch a valid release JSON from the remote"): the manifest is missing.
    if (/valid release json/i.test(text)) return 'none';
    throw new InstallUpdateError(
      /network|connect|dns|timed? ?out|offline|error sending request/i.test(text) ? 'offline' : 'failed',
    );
  }
  try {
    await api.relaunch();
  } catch {
    throw new InstallUpdateError('restart');
  }
  return 'installed';
}
