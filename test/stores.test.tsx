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

describe('draft store', () => {
  it('loads a draft saved before zustand', async () => {
    const { freshDraft } = await import('../src/draft');
    localStorage.setItem('tallylift.draft', JSON.stringify({ ...freshDraft(), step: 'sessions', from: 'own' }));
    vi.resetModules();
    const { loadDraft } = await import('../src/draft');
    expect(loadDraft()).toMatchObject({ step: 'sessions', from: 'own' });
  });

  it('drops a draft from the old numbered wizard', async () => {
    localStorage.setItem('tallylift.draft', JSON.stringify({ step: 3, from: 'own', customNames: [] }));
    const { loadDraft } = await import('../src/draft');
    expect(loadDraft()).toBeNull();
  });

  it('tells the draft step hook when a draft is saved and cleared', async () => {
    const { clearDraft, freshDraft, saveDraft, useDraftStep } = await import('../src/draft');
    const { result } = renderHook(() => useDraftStep());
    expect(result.current).toBeNull();
    act(() => saveDraft(freshDraft()));
    expect(result.current).toEqual({ n: 1, of: 4 });
    expect(saved('tallylift.draft')).toMatchObject({ state: { draft: { step: 'start' } }, version: 1 });
    act(() => clearDraft());
    expect(result.current).toBeNull();
    expect(localStorage.getItem('tallylift.draft')).toBeNull();
  });
});

describe('onboarding store', () => {
  it('loads the three keys saved before zustand, then removes them', async () => {
    localStorage.setItem('tallylift.firstRun', 'wizard');
    localStorage.setItem('tallylift.firstSetDone', '1');
    const { useOnboardingStore } = await import('../src/Onboarding');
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
    const { markSetLogged, setFirstRun, useOnboardingStore } = await import('../src/Onboarding');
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

describe('toast store', () => {
  it('shows and dismisses a toast', async () => {
    const { dismissToast, showToast, useToastStore } = await import('../src/toast');
    showToast('Saved');
    expect(useToastStore.getState().toast?.text).toBe('Saved');
    dismissToast();
    expect(useToastStore.getState().toast).toBeNull();
  });
});
