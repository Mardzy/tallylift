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
    expect(useSettingsStore.getState()).toEqual({ theme: 'dark', leftHanded: true, units: 'imperial', warmups: false });
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.hand).toBe('left');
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
    expect(document.documentElement.dataset.hand).toBe('left');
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
  const TOKEN_SLOT = 'tallylift.secret.tallylift.github-token';

  it('loads a bare config saved before zustand and moves its token to the secret store', async () => {
    localStorage.setItem('tallylift.github', JSON.stringify(config));
    const { getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    expect(getConfig()).toBeNull(); // the token is not loaded yet
    await loadGitHubToken();
    expect(getConfig()).toEqual({ ...config, branch: 'main' });
    expect(localStorage.getItem(TOKEN_SLOT)).toBe('t');
    expect(localStorage.getItem('tallylift.github')).not.toContain('"t"');
    expect(JSON.parse(localStorage.getItem('tallylift.github') ?? '{}')).toEqual({
      state: { config: { owner: 'o', repo: 'r', branch: 'main' } },
      version: 2,
    });
  });

  it('moves a token saved by the zustand version too', async () => {
    localStorage.setItem('tallylift.github', JSON.stringify({ state: { config }, version: 1 }));
    const { getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    await loadGitHubToken();
    expect(getConfig()?.token).toBe('t');
    expect(localStorage.getItem(TOKEN_SLOT)).toBe('t');
    expect(localStorage.getItem('tallylift.github')).not.toContain('"token"');
  });

  it('reads the token from the secret store on later starts', async () => {
    localStorage.setItem(
      'tallylift.github',
      JSON.stringify({ state: { config: { ...config, token: undefined } }, version: 2 }),
    );
    localStorage.setItem(TOKEN_SLOT, 'stored');
    const { getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    await loadGitHubToken();
    expect(getConfig()?.token).toBe('stored');
  });

  it('keeps the old token in localStorage when the store cannot save it, and uses it this run', async () => {
    localStorage.setItem('tallylift.github', JSON.stringify(config));
    const { getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    const failing = { get: async () => null, set: () => Promise.reject(new Error('x')), remove: async () => undefined };
    await loadGitHubToken(failing);
    expect(getConfig()?.token).toBe('t');
    expect(JSON.parse(localStorage.getItem('tallylift.github') ?? '{}').token).toBe('t');
  });

  it('is not connected when the store cannot be read and holds no old token', async () => {
    localStorage.setItem(
      'tallylift.github',
      JSON.stringify({ state: { config: { owner: 'o', repo: 'r' } }, version: 2 }),
    );
    const { getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    const failing = {
      get: () => Promise.reject(new Error('x')),
      set: async () => undefined,
      remove: async () => undefined,
    };
    await loadGitHubToken(failing);
    expect(getConfig()).toBeNull();
  });

  it('gives up on a store that never answers, keeping the old token in localStorage', async () => {
    localStorage.setItem('tallylift.github', JSON.stringify(config));
    const { getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    const hung = {
      get: () => new Promise<string | null>(() => undefined),
      set: async () => undefined,
      remove: async () => undefined,
    };
    await loadGitHubToken(hung, 20);
    expect(getConfig()).toBeNull();
    expect(JSON.parse(localStorage.getItem('tallylift.github') ?? '{}').token).toBe('t');
  });

  it('ignores a store answer that arrives after the timeout, so it cannot undo what the person did meanwhile', async () => {
    localStorage.setItem(
      'tallylift.github',
      JSON.stringify({ state: { config: { ...config, token: undefined } }, version: 2 }),
    );
    const { getConfig, loadGitHubToken, useGitHubConfigStore } = await import('../src/data/github-sync');
    let answer: (token: string) => void = () => undefined;
    const late = {
      get: () => new Promise<string | null>(resolve => (answer = resolve)),
      set: async () => undefined,
      remove: async () => undefined,
    };
    await loadGitHubToken(late, 10);
    const other = { owner: 'x', repo: 'y', branch: 'main', token: 'new' };
    useGitHubConfigStore.setState({ config: other });
    answer('old');
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(getConfig()).toEqual(other);
  });

  it('does not delete a token the person saved while the first check was stalled', async () => {
    const { loadGitHubToken } = await import('../src/data/github-sync');
    const remove = vi.fn(async () => undefined);
    let answer: (token: string) => void = () => undefined;
    const late = {
      get: () => new Promise<string | null>(resolve => (answer = resolve)),
      set: async () => undefined,
      remove,
    };
    await loadGitHubToken(late, 10);
    answer('just-saved');
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(remove).not.toHaveBeenCalled();
  });

  it('does not reject when the store throws while nothing is connected', async () => {
    const { loadGitHubToken } = await import('../src/data/github-sync');
    const failing = {
      get: () => Promise.reject(new Error('x')),
      set: async () => undefined,
      remove: () => Promise.reject(new Error('x')),
    };
    await expect(loadGitHubToken(failing)).resolves.toBeUndefined();
  });

  it('deletes a token left in the store when no repo is connected', async () => {
    localStorage.setItem(TOKEN_SLOT, 'orphan');
    const { loadGitHubToken } = await import('../src/data/github-sync');
    await loadGitHubToken();
    expect(localStorage.getItem(TOKEN_SLOT)).toBeNull();
  });

  it('forgets the token on disconnect, deleting it from the store and leaving nothing under the key', async () => {
    localStorage.setItem(
      'tallylift.github',
      JSON.stringify({ state: { config: { ...config, token: undefined } }, version: 2 }),
    );
    localStorage.setItem(TOKEN_SLOT, 't');
    const { disconnect, getConfig, loadGitHubToken } = await import('../src/data/github-sync');
    await loadGitHubToken();
    expect(getConfig()?.token).toBe('t');
    await disconnect();
    expect(getConfig()).toBeNull();
    expect(localStorage.getItem('tallylift.github')).toBeNull();
    expect(localStorage.getItem(TOKEN_SLOT)).toBeNull();
  });
});
