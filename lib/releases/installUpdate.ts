/** Why installing failed. A code, never a sentence: the screen words it. */
export type InstallErrorCode = 'offline' | 'failed';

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

/**
 * Ask the app's own updater for a newer signed build, install it and restart. The plugin checks the signature against
 * the public key in tauri.macos.conf.json and installs nothing that fails. Returns false when there is nothing newer.
 * Throws `InstallUpdateError`; the app is left as it was.
 */
export async function installUpdate(api: UpdaterApi): Promise<boolean> {
  try {
    const { check, relaunch } = api;
    const update = await check();
    if (!update) return false;
    await update.downloadAndInstall();
    await relaunch();
    return true;
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    throw new InstallUpdateError(
      /network|connect|dns|timed? ?out|offline|error sending request/i.test(text) ? 'offline' : 'failed',
    );
  }
}
