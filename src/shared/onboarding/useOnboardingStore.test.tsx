// The onboarding store keeps its key, and still takes in the three keys saved before zustand.
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe('onboarding store', () => {
  it('reads the same localStorage key as before', async () => {
    localStorage.setItem(
      'tallylift.onboarding',
      JSON.stringify({ state: { firstRun: 'wizard', firstSetDone: true, profileCardOff: false }, version: 1 }),
    );
    const { ONBOARDING_KEY, useOnboardingStore } = await import('./useOnboardingStore');
    expect(ONBOARDING_KEY).toBe('tallylift.onboarding');
    expect(useOnboardingStore.getState()).toEqual({ firstRun: 'wizard', firstSetDone: true, profileCardOff: false });
  });

  it('loads the three keys saved before zustand, then removes them', async () => {
    localStorage.setItem('tallylift.firstRun', 'empty');
    localStorage.setItem('tallylift.firstSetDone', '1');
    const { useOnboardingStore } = await import('./useOnboardingStore');
    expect(useOnboardingStore.getState()).toEqual({ firstRun: 'empty', firstSetDone: true, profileCardOff: false });
    act(() => {
      useOnboardingStore.setState({ profileCardOff: true });
    });
    expect(localStorage.getItem('tallylift.firstRun')).toBeNull();
    expect(localStorage.getItem('tallylift.firstSetDone')).toBeNull();
  });

  it('marks the first set only after a first run, and only once', async () => {
    const { markSetLogged, setFirstRun, useOnboardingStore } = await import('./useOnboardingStore');
    act(() => markSetLogged());
    expect(useOnboardingStore.getState().firstSetDone).toBe(false);
    act(() => setFirstRun('wizard'));
    act(() => markSetLogged());
    expect(useOnboardingStore.getState().firstSetDone).toBe(true);
  });

  it('is the store the legacy path re-exports', async () => {
    const shared = await import('./useOnboardingStore');
    const legacy = await import('../../Onboarding');
    expect(legacy.useOnboardingStore).toBe(shared.useOnboardingStore);
  });
});
