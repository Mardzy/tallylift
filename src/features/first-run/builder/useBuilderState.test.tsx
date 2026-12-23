import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDraft, loadDraft, saveDraft, freshDraft } from '../../../shared/onboarding';
import exercises from '../../../../exercises.json';
import type { ExerciseNames } from '../../../../lib/types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as React from 'react';
import { createFsStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import { useBuilderState } from './useBuilderState';

const library = exercises as ExerciseNames;
const store = createFsStore(memoryFs({ '.coach.json': JSON.stringify({ default_athlete: 'paul' }) }), library);
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);
const build = () => renderHook(() => useBuilderState({ store, library, onChanged: () => undefined }), { wrapper });

beforeEach(() => {
  clearDraft();
  window.scrollTo = vi.fn();
  location.hash = '#/build';
});
afterEach(() => clearDraft());

describe('useBuilderState', () => {
  it('starts on the first step with no choice', () => {
    const { result } = build();
    expect(result.current.draft.step).toBe('start');
    expect(result.current.progress).toEqual({ n: 1, of: 4 });
    expect(result.current.canNext).toBe(false);
  });

  it('picks up a saved draft', () => {
    saveDraft({ ...freshDraft(), from: 'own', step: 'sessions' });
    const { result } = build();
    expect(result.current.draft.step).toBe('sessions');
    expect(result.current.progress).toEqual({ n: 2, of: 4 });
  });

  it('your own split goes on to the session names, four steps in all', () => {
    const { result } = build();
    act(() => result.current.pick('own'));
    expect(result.current.draft.step).toBe('sessions');
    expect(result.current.progress).toEqual({ n: 2, of: 4 });
  });

  it('full body skips the names: three steps', () => {
    const { result } = build();
    act(() => result.current.pick('full-body'));
    expect(result.current.draft.step).toBe('edit');
    expect(result.current.progress).toEqual({ n: 2, of: 3 });
  });

  it('Next and Back move along the steps', () => {
    const { result } = build();
    act(() => result.current.pick('own'));
    act(() => result.current.next());
    expect(result.current.draft.step).toBe('edit');
    act(() => result.current.back());
    expect(result.current.draft.step).toBe('sessions');
  });

  it('saves the draft on every change', () => {
    const { result } = build();
    expect(loadDraft()?.step).toBe('start');
    act(() => result.current.pick('own'));
    expect(loadDraft()).toMatchObject({ from: 'own', step: 'sessions' });
    act(() => result.current.renameSession(0, 'Push'));
    expect(loadDraft()?.customNames[0]).toBe('Push');
    act(() => result.current.setSessionCount(2));
    expect(loadDraft()?.customNames).toEqual(['Push', 'Session 2']);
  });

  it('opens each step at its top', () => {
    const { result } = build();
    act(() => result.current.pick('own'));
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it('asks before discarding, then clears the draft and leaves', () => {
    const { result } = build();
    act(() => result.current.pick('own'));
    act(() => result.current.askDiscard());
    expect(result.current.discarding).toBe(true);
    act(() => result.current.cancelDiscard());
    expect(result.current.discarding).toBe(false);
    expect(loadDraft()).not.toBeNull();
    act(() => result.current.discard());
    expect(loadDraft()).toBeNull();
    expect(location.hash).toBe('#/today');
  });
});
