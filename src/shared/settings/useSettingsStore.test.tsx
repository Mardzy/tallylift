// The settings store keeps the key and shapes it had in src/settings.ts. Each store hydrates when its module loads, so
// every test seeds localStorage first, then imports a fresh copy.
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe('settings store', () => {
  it('reads the same localStorage key as before', async () => {
    localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true, units: 'imperial' }));
    const { SETTINGS_KEY, useSettingsStore } = await import('./useSettingsStore');
    expect(SETTINGS_KEY).toBe('tallylift.settings');
    expect(useSettingsStore.getState()).toEqual({ theme: 'dark', leftHanded: true, units: 'imperial' });
  });

  it('saves under that key and applies the choice to <html>', async () => {
    const { setSettings } = await import('./useSettingsStore');
    act(() => setSettings({ theme: 'dark', leftHanded: true }));
    expect(JSON.parse(localStorage.getItem('tallylift.settings') ?? 'null')).toMatchObject({
      state: { theme: 'dark', leftHanded: true },
      version: 1,
    });
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.hand).toBe('left');
  });

  it('falls back to the defaults for missing or unknown values', async () => {
    const { toSettings } = await import('./useSettingsStore');
    expect(toSettings({ theme: 'neon', units: 'furlongs' })).toMatchObject({ theme: 'light', leftHanded: false });
  });

  it('is the store the legacy path re-exports', async () => {
    const shared = await import('./useSettingsStore');
    const legacy = await import('../../settings');
    expect(legacy.useSettingsStore).toBe(shared.useSettingsStore);
  });
});
