/** Why the in-app Android update stopped. A code, never a sentence: the screen words it. */
export type AndroidInstallErrorCode =
  | 'permission' // "Install unknown apps" is off for TallyLift
  | 'offline'
  | 'unpublished' // the APK or its checksum is not on the release (yet)
  | 'too-large'
  | 'busy'
  | 'cancelled' // the user declined Android's prompt; the file is kept
  | 'not-newer' // the file is not newer than the installed app (stale check, or already updated)
  | 'wrong-signer' // signed with another key than the installed app: Android would refuse it too
  | 'unverified' // the file failed another check (hash, package, signature): nothing was installed
  | 'failed';

export class AndroidInstallError extends Error {
  constructor(readonly code: AndroidInstallErrorCode) {
    super(code);
  }
}

const PLUGIN_CODES: Record<string, AndroidInstallErrorCode> = {
  ERR_NEEDS_PERMISSION: 'permission',
  ERR_OFFLINE: 'offline',
  ERR_CHECKSUM_MISSING: 'unpublished',
  ERR_TOO_LARGE: 'too-large',
  ERR_BUSY: 'busy',
  ERR_INSTALL_CANCELLED: 'cancelled',
  ERR_URL_NOT_ALLOWED: 'unverified',
  ERR_ASSET_NAME: 'unverified',
  ERR_REDIRECT_NOT_ALLOWED: 'unverified',
  ERR_HASH_MISMATCH: 'unverified',
  ERR_PACKAGE_MISMATCH: 'unverified',
  ERR_INVALID_APK: 'unverified',
  ERR_VERSION_NOT_NEWER: 'not-newer',
  ERR_CERT_MISMATCH: 'wrong-signer',
  ERR_CERT_UNAVAILABLE: 'unverified',
  ERR_DOWNLOAD_FAILED: 'failed',
  ERR_NOTHING_TO_INSTALL: 'failed',
  ERR_INSTALL_FAILED: 'failed',
};

/** Map what the update-install plugin rejected with (its `ERR_*` string) to a code. Anything unknown is `failed`. */
export function androidErrorCode(rejection: unknown): AndroidInstallErrorCode {
  const text = typeof rejection === 'string' ? rejection : rejection instanceof Error ? rejection.message : '';
  return PLUGIN_CODES[text.trim()] ?? 'failed';
}

/** The one place the plugin accepts an APK from: this repository's release asset for `version`. */
export function androidApkUrl(version: string): string {
  return `https://github.com/Mardzy/tallylift/releases/download/v${version}/TallyLift-${version}.apk`;
}

export interface DownloadProgress {
  phase: 'downloading' | 'verifying' | 'ready' | 'syncing';
  received: number;
  total: number;
}

/** The slice of the update-install plugin this uses, so tests can stand in for it. Each method rejects with an `ERR_*` string. */
export interface AndroidInstallApi {
  canInstallUnknownApps: () => Promise<boolean>;
  download: (url: string, version: string, onProgress: (p: DownloadProgress) => void) => Promise<void>;
  /** `onSyncing(true)` while waiting changes are pushed to GitHub first, `onSyncing(false)` when that ends. */
  install: (onSyncing: (syncing: boolean) => void) => Promise<void>;
  openSettings: () => Promise<void>;
}

/**
 * Download, verify and hand `version` to Android's installer. Checks the install permission first, so the user is not
 * made to wait for a download that could not be installed. Throws `AndroidInstallError`.
 */
export async function installAndroidUpdate(
  api: AndroidInstallApi,
  version: string,
  onProgress: (p: DownloadProgress) => void,
): Promise<void> {
  try {
    if (!(await api.canInstallUnknownApps())) throw new AndroidInstallError('permission');
    await api.download(androidApkUrl(version), version, onProgress);
    // Android's prompt comes next: say so even if the plugin's last message was `verifying`.
    onProgress({ phase: 'ready', received: 0, total: 0 });
    await api.install(syncing => onProgress({ phase: syncing ? 'syncing' : 'ready', received: 0, total: 0 }));
  } catch (error) {
    throw error instanceof AndroidInstallError ? error : new AndroidInstallError(androidErrorCode(error));
  }
}
