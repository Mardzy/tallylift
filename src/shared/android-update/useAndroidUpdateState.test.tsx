import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { DownloadProgress } from '../../../lib/releases';
import { createAndroidUpdateStore } from './androidUpdateStore';
import { androidUpdaterAvailable, useAndroidUpdateState } from './useAndroidUpdateState';

const android = 'Mozilla/5.0 (Linux; Android 14)';

describe('androidUpdaterAvailable', () => {
  it('is true only in the Tauri shell on Android', () => {
    expect(androidUpdaterAvailable({ __TAURI_INTERNALS__: {} }, android)).toBe(true);
    expect(androidUpdaterAvailable({}, android)).toBe(false);
    expect(androidUpdaterAvailable({ __TAURI_INTERNALS__: {} }, 'Mozilla/5.0 (Macintosh)')).toBe(false);
  });
});

describe('useAndroidUpdateState', () => {
  it('shows the store, and a screen opened mid-download sees the same progress', async () => {
    let report!: (p: DownloadProgress) => void;
    const store = createAndroidUpdateStore({
      canInstallUnknownApps: async () => true,
      download: (_u, _v, on) => {
        report = on;
        return new Promise<void>(() => undefined);
      },
      install: async () => undefined,
      openSettings: async () => undefined,
    });
    const first = renderHook(() => useAndroidUpdateState(store));
    act(() => first.result.current.install('1.2.3'));
    await act(async () => undefined);
    act(() => report({ phase: 'downloading', received: 10, total: 40 }));
    expect(first.result.current).toMatchObject({ step: 'downloading', progress: { received: 10, total: 40 } });
    first.unmount();
    act(() => report({ phase: 'downloading', received: 30, total: 40 }));
    const second = renderHook(() => useAndroidUpdateState(store));
    expect(second.result.current).toMatchObject({ step: 'downloading', progress: { received: 30, total: 40 } });
  });
});
