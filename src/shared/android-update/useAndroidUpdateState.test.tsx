import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSyncBeforeInstall } from '../sync';
import type { DownloadProgress } from '../../../lib/releases';
import { createAndroidUpdateStore } from './androidUpdateStore';
import { androidUpdaterAvailable, pluginApi, useAndroidUpdateState } from './useAndroidUpdateState';

const invoke = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('@tauri-apps/api/core', () => ({ invoke, Channel: class {} }));

afterEach(() => {
  setSyncBeforeInstall(null);
  invoke.mockClear();
});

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

describe('pluginApi.install', () => {
  it('pushes waiting changes to GitHub before it asks Android to install', async () => {
    const order: string[] = [];
    setSyncBeforeInstall(async () => void order.push('sync'));
    invoke.mockImplementationOnce(async () => void order.push('install'));
    await pluginApi.install(vi.fn());
    expect(order).toEqual(['sync', 'install']);
  });

  it('tells the caller while the push runs, and when it ends', async () => {
    const calls: string[] = [];
    setSyncBeforeInstall(async () => void calls.push('sync'));
    await pluginApi.install(s => calls.push(s ? 'on' : 'off'));
    expect(calls).toEqual(['sync', 'on', 'off']); // the push starts, the label goes on in the same tick, then off
  });

  it('says nothing about syncing when nothing waits to go out', async () => {
    setSyncBeforeInstall(() => undefined);
    const onSyncing = vi.fn();
    await pluginApi.install(onSyncing);
    expect(onSyncing).not.toHaveBeenCalled();
  });

  it('installs without sync when GitHub sync is off', async () => {
    const onSyncing = vi.fn();
    await pluginApi.install(onSyncing);
    expect(onSyncing).not.toHaveBeenCalled();
    expect(invoke).toHaveBeenCalledWith('plugin:update-install|install_update');
  });
});
