import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AndroidInstallApi } from '../../../lib/releases';
import { androidUpdaterAvailable, useAndroidUpdateState } from './useAndroidUpdateState';

const android = 'Mozilla/5.0 (Linux; Android 14)';

describe('androidUpdaterAvailable', () => {
  it('is true only in the Tauri shell on Android', () => {
    expect(androidUpdaterAvailable({ __TAURI_INTERNALS__: {} }, android)).toBe(true);
    expect(androidUpdaterAvailable({}, android)).toBe(false);
    expect(androidUpdaterAvailable({ __TAURI_INTERNALS__: {} }, 'Mozilla/5.0 (Macintosh)')).toBe(false);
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

describe('useAndroidUpdateState', () => {
  it('starts idle with no error', () => {
    const { result } = renderHook(() => useAndroidUpdateState(api()));
    expect(result.current).toMatchObject({ step: 'idle', error: null });
  });

  it('follows the plugin phases and returns to idle', async () => {
    let report!: (p: { phase: 'downloading' | 'verifying' | 'ready'; received: number; total: number }) => void;
    let finish!: () => void;
    const a = api({
      download: vi.fn(async (_u, _v, onProgress) => {
        report = onProgress;
        await new Promise<void>(r => (finish = r));
      }),
    });
    const { result } = renderHook(() => useAndroidUpdateState(a));
    act(() => result.current.install('1.2.3'));
    await waitFor(() => expect(report).toBeDefined());
    act(() => report({ phase: 'downloading', received: 50, total: 200 }));
    expect(result.current).toMatchObject({ step: 'downloading', progress: { received: 50, total: 200 } });
    act(() => report({ phase: 'verifying', received: 200, total: 200 }));
    expect(result.current.step).toBe('verifying');
    act(() => report({ phase: 'ready', received: 200, total: 200 }));
    expect(result.current.step).toBe('installing');
    await act(async () => finish());
    await waitFor(() => expect(result.current.step).toBe('idle'));
    expect(a.install).toHaveBeenCalledOnce();
  });

  it('ignores a second tap while one is running', async () => {
    let finish!: () => void;
    const a = api({ download: vi.fn(() => new Promise<void>(r => (finish = r))) });
    const { result } = renderHook(() => useAndroidUpdateState(a));
    act(() => result.current.install('1.2.3'));
    act(() => result.current.install('1.2.3'));
    await waitFor(() => expect(finish).toBeDefined());
    await act(async () => finish());
    await waitFor(() => expect(result.current.step).toBe('idle'));
    expect(a.download).toHaveBeenCalledOnce();
  });

  it('reports the error code and clears it on the next try', async () => {
    const a = api({ canInstallUnknownApps: vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true) });
    const { result } = renderHook(() => useAndroidUpdateState(a));
    act(() => result.current.install('1.2.3'));
    await waitFor(() => expect(result.current.error).toBe('permission'));
    expect(result.current.step).toBe('idle');
    act(() => result.current.install('1.2.3'));
    await waitFor(() => expect(a.install).toHaveBeenCalled());
    await waitFor(() => expect(result.current.error).toBeNull());
  });

  it('opens the Android settings page', () => {
    const a = api();
    const { result } = renderHook(() => useAndroidUpdateState(a));
    act(() => result.current.openSettings());
    expect(a.openSettings).toHaveBeenCalledOnce();
  });
});
