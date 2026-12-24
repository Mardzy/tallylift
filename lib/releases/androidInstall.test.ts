import { describe, expect, it, vi } from 'vitest';
import {
  androidApkUrl,
  androidErrorCode,
  AndroidInstallError,
  installAndroidUpdate,
  type AndroidInstallApi,
  type AndroidInstallErrorCode,
} from './androidInstall';

describe('androidErrorCode', () => {
  const cases: [string, AndroidInstallErrorCode][] = [
    ['ERR_NEEDS_PERMISSION', 'permission'],
    ['ERR_OFFLINE', 'offline'],
    ['ERR_CHECKSUM_MISSING', 'unpublished'],
    ['ERR_TOO_LARGE', 'too-large'],
    ['ERR_BUSY', 'busy'],
    ['ERR_INSTALL_CANCELLED', 'cancelled'],
    ['ERR_URL_NOT_ALLOWED', 'unverified'],
    ['ERR_ASSET_NAME', 'unverified'],
    ['ERR_REDIRECT_NOT_ALLOWED', 'unverified'],
    ['ERR_HASH_MISMATCH', 'unverified'],
    ['ERR_PACKAGE_MISMATCH', 'unverified'],
    ['ERR_INVALID_APK', 'unverified'],
    ['ERR_VERSION_NOT_NEWER', 'not-newer'],
    ['ERR_CERT_MISMATCH', 'wrong-signer'],
    ['ERR_CERT_UNAVAILABLE', 'unverified'],
    ['ERR_DOWNLOAD_FAILED', 'failed'],
    ['ERR_NOTHING_TO_INSTALL', 'failed'],
    ['ERR_INSTALL_FAILED', 'failed'],
  ];
  it.each(cases)('maps %s to %s', (code, expected) => {
    expect(androidErrorCode(code)).toBe(expected);
    expect(androidErrorCode(new Error(code))).toBe(expected);
  });
  it('maps anything unknown to failed', () => {
    expect(androidErrorCode('ERR_NEW_ONE')).toBe('failed');
    expect(androidErrorCode(undefined)).toBe('failed');
  });
});

describe('androidApkUrl', () => {
  it('is the release asset the plugin accepts', () => {
    expect(androidApkUrl('1.2.3')).toBe(
      'https://github.com/Mardzy/tallylift/releases/download/v1.2.3/TallyLift-1.2.3.apk',
    );
  });
});

function api(over: Partial<AndroidInstallApi> = {}): AndroidInstallApi {
  return {
    canInstallUnknownApps: vi.fn().mockResolvedValue(true),
    download: vi.fn().mockResolvedValue(undefined),
    install: vi.fn().mockResolvedValue(undefined),
    openSettings: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
}

describe('installAndroidUpdate', () => {
  it('checks the permission, downloads, then installs', async () => {
    const a = api();
    const onProgress = vi.fn();
    await installAndroidUpdate(a, '1.2.3', onProgress);
    expect(a.download).toHaveBeenCalledWith(androidApkUrl('1.2.3'), '1.2.3', onProgress);
    expect(a.install).toHaveBeenCalledOnce();
  });
  it('reports ready once the download is done, before Android asks', async () => {
    const order: string[] = [];
    const a = api({
      download: vi.fn(async (_u, _v, on) => {
        on({ phase: 'verifying', received: 9, total: 9 });
        order.push('downloaded');
      }),
      install: vi.fn(async () => void order.push('install')),
    });
    await installAndroidUpdate(a, '1.2.3', p => order.push(p.phase));
    expect(order).toEqual(['verifying', 'downloaded', 'ready', 'install']);
  });
  it('reports syncing while waiting changes go to GitHub, then ready', async () => {
    const order: string[] = [];
    const a = api({
      install: vi.fn(async (onSyncing: (s: boolean) => void) => {
        onSyncing(true);
        onSyncing(false);
      }),
    });
    await installAndroidUpdate(a, '1.2.3', p => order.push(p.phase));
    expect(order).toEqual(['ready', 'syncing', 'ready']);
  });
  it('stops with permission before downloading anything', async () => {
    const a = api({ canInstallUnknownApps: vi.fn().mockResolvedValue(false) });
    await expect(installAndroidUpdate(a, '1.2.3', vi.fn())).rejects.toMatchObject({ code: 'permission' });
    expect(a.download).not.toHaveBeenCalled();
  });
  it('turns a download rejection into its code and never installs', async () => {
    const a = api({ download: vi.fn().mockRejectedValue('ERR_OFFLINE') });
    await expect(installAndroidUpdate(a, '1.2.3', vi.fn())).rejects.toEqual(new AndroidInstallError('offline'));
    expect(a.install).not.toHaveBeenCalled();
  });
  it('turns a declined Android prompt into cancelled', async () => {
    const a = api({ install: vi.fn().mockRejectedValue('ERR_INSTALL_CANCELLED') });
    await expect(installAndroidUpdate(a, '1.2.3', vi.fn())).rejects.toMatchObject({ code: 'cancelled' });
  });
});
