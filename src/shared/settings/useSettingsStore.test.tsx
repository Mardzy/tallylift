// The settings store keeps the key and shapes it had in src/settings.ts. Each store hydrates when its module loads, so
// every test seeds localStorage first, then imports a fresh copy.
import { act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { DARK_PAGE_BACKGROUND } from '../../theme';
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
    expect(useSettingsStore.getState()).toEqual({ theme: 'dark', leftHanded: true, units: 'imperial', warmups: false });
  });

  it('keeps warm-up tracking off unless it was turned on (#971)', async () => {
    const { toSettings } = await import('./useSettingsStore');
    expect(toSettings({}).warmups).toBe(false);
    expect(toSettings({ warmups: 'yes' }).warmups).toBe(false);
    expect(toSettings({ warmups: true }).warmups).toBe(true);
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

  it('paints the page background with the theme, so no light strip shows behind the status bar (#687)', async () => {
    const { setSettings } = await import('./useSettingsStore');
    act(() => setSettings({ theme: 'dark' }));
    expect(document.documentElement.style.background).toBe(DARK_PAGE_BACKGROUND);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    act(() => setSettings({ theme: 'light' }));
    expect(document.documentElement.style.background).toBe('');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('repaints <html> when the phone flips its theme under "Follow system"', async () => {
    let flip = vi.fn();
    let dark = false;
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return dark;
      },
      addEventListener: (_: string, cb: () => void) => (flip = vi.fn(cb)),
      removeEventListener: vi.fn(),
    }));
    const { setSettings } = await import('./useSettingsStore');
    act(() => setSettings({ theme: 'system' }));
    expect(document.documentElement.style.background).toBe('');
    dark = true;
    flip();
    expect(document.documentElement.style.background).toBe(DARK_PAGE_BACKGROUND);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    vi.unstubAllGlobals();
  });

  it('paints the same dark colour before the first paint as the app uses after it', () => {
    expect(readFileSync('public/theme-init.js', 'utf8')).toContain(`'${DARK_PAGE_BACKGROUND}'`);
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
