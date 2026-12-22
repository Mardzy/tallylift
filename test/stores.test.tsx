// The zustand stores (#45) still load what the app saved before zustand, under the same keys, and save the new shape.
// Each store hydrates when its module loads, so every test seeds localStorage first, then imports a fresh copy.
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
const saved = (key: string): unknown => JSON.parse(localStorage.getItem(key) ?? 'null');

describe('settings store', () => {
  it('loads the bare object saved before zustand', async () => {
    localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true, units: 'imperial' }));
    const { useSettingsStore } = await import('../src/settings');
    expect(useSettingsStore.getState()).toEqual({ theme: 'dark', leftHanded: true, units: 'imperial' });
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(document.documentElement.dataset['hand']).toBe('left');
  });

  it('fills missing or unknown values with defaults', async () => {
    localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'neon' }));
    const { useSettingsStore } = await import('../src/settings');
    expect(useSettingsStore.getState()).toMatchObject({ theme: 'light', leftHanded: false });
  });

  it('saves with a version and applies changes to <html>', async () => {
    const { setSettings, useSettings } = await import('../src/settings');
    const { result } = renderHook(() => useSettings());
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.leftHanded).toBe(true);
    expect(document.documentElement.dataset['hand']).toBe('left');
    expect(saved('tallylift.settings')).toMatchObject({ state: { leftHanded: true }, version: 1 });
  });

  it('loads its own saved shape', async () => {
    localStorage.setItem('tallylift.settings', JSON.stringify({ state: { theme: 'system' }, version: 1 }));
    const { useSettingsStore } = await import('../src/settings');
    expect(useSettingsStore.getState().theme).toBe('system');
  });
});

describe('onboarding store', () => {
  it('loads the three keys saved before zustand, then removes them', async () => {
    localStorage.setItem('tallylift.firstRun', 'wizard');
    localStorage.setItem('tallylift.firstSetDone', '1');
    const { useOnboardingStore } = await import('../src/shared/onboarding');
    expect(useOnboardingStore.getState()).toEqual({ firstRun: 'wizard', firstSetDone: true, profileCardOff: false });
    act(() => {
      useOnboardingStore.setState({ profileCardOff: true });
    });
    expect(localStorage.getItem('tallylift.firstRun')).toBeNull();
    expect(saved('tallylift.onboarding')).toMatchObject({
      state: { firstRun: 'wizard', firstSetDone: true, profileCardOff: true },
      version: 1,
    });
  });

  it('marks the first set only after a first run', async () => {
    const { markSetLogged, setFirstRun, useOnboardingStore } = await import('../src/shared/onboarding');
    markSetLogged();
    expect(useOnboardingStore.getState().firstSetDone).toBe(false);
    setFirstRun('wizard');
    markSetLogged();
    expect(useOnboardingStore.getState().firstSetDone).toBe(true);
  });
});

describe('GitHub config store', () => {
  const config = { token: 't', owner: 'o', repo: 'r', branch: '' };

  it('loads the bare config saved before zustand, under the same key', async () => {
    localStorage.setItem('tallylift.github', JSON.stringify(config));
    const { getConfig } = await import('../src/data/github-sync');
    expect(getConfig()).toEqual({ ...config, branch: 'main' });
  });

  it('forgets the token on disconnect, leaving nothing under the key', async () => {
    localStorage.setItem('tallylift.github', JSON.stringify({ state: { config }, version: 1 }));
    const { disconnect, getConfig } = await import('../src/data/github-sync');
    expect(getConfig()?.token).toBe('t');
    disconnect();
    expect(getConfig()).toBeNull();
    expect(localStorage.getItem('tallylift.github')).toBeNull();
  });
});
