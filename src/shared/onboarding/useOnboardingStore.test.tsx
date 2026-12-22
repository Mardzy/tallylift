// The onboarding store keeps its key, and still takes in the three keys saved before zustand; the draft store likewise.
import { act, renderHook } from '@testing-library/react';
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
});

const saved = (key: string): unknown => JSON.parse(localStorage.getItem(key) ?? 'null');

describe('draft store', () => {
  it('loads a draft saved before zustand', async () => {
    const { freshDraft } = await import('./draft');
    localStorage.setItem('tallylift.draft', JSON.stringify({ ...freshDraft(), step: 'sessions', from: 'own' }));
    vi.resetModules();
    const { loadDraft } = await import('./useOnboardingStore');
    expect(loadDraft()).toMatchObject({ step: 'sessions', from: 'own' });
  });

  it('drops a draft from the old numbered wizard', async () => {
    localStorage.setItem('tallylift.draft', JSON.stringify({ step: 3, from: 'own', customNames: [] }));
    const { loadDraft } = await import('./useOnboardingStore');
    expect(loadDraft()).toBeNull();
  });

  it('tells the draft step hook when a draft is saved and cleared', async () => {
    const { freshDraft } = await import('./draft');
    const { clearDraft, saveDraft, useDraftStep } = await import('./useOnboardingStore');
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
