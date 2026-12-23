import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { todayIso } from '../../../../lib/dates';
import { createFsStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import { planToProgram } from '../../../../lib/templates';
import type { ExerciseNames } from '../../../../lib/types';
import { clearDraft, freshDraft, loadDraft, saveDraft, withPlan } from '../../../shared/onboarding';
import { useFinishState } from './useFinishState';

const library = exercises as ExerciseNames;
const plan = withPlan({ ...freshDraft(), from: 'full-body', step: 'check' }).plan!;
const coach = JSON.stringify({ default_athlete: 'paul' });

function setup(files: Record<string, string> = {}) {
  const fs = memoryFs({ '.coach.json': coach, ...files });
  const store = createFsStore(fs, library);
  const onChanged = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useFinishState({ store, library, onChanged, plan }), { wrapper });
  return { fs, store, onChanged, ...hook };
}

beforeEach(() => {
  clearDraft();
  saveDraft({ ...freshDraft(), from: 'full-body', step: 'check' });
  location.hash = '#/build';
});
afterEach(() => clearDraft());

describe('useFinishState', () => {
  it('sums up the plan', async () => {
    const { result } = setup();
    expect(result.current.summary?.sets.length).toBeGreaterThan(0);
    await waitFor(() => expect(result.current.replacing).toBe(false));
  });

  it('starts the split, logs the first session, clears the draft and goes to Train', async () => {
    const { result, fs, onChanged } = setup();
    await waitFor(() => expect(result.current.checking).toBe(false));
    await act(async () => result.current.start());
    await waitFor(() => expect(location.hash).toBe('#/today'));
    expect(fs.files['athletes/paul/program.md']).toBe(planToProgram(plan));
    expect(fs.files[`athletes/paul/log/${todayIso()}.md`]).toBeTruthy();
    expect(loadDraft()).toBeNull();
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('does not start until it knows whether a split is already running', async () => {
    const old = planToProgram({ ...plan, name: 'Old' });
    const { result, fs, onChanged } = setup({ 'athletes/paul/program.md': old });
    expect(result.current.checking).toBe(true);
    act(() => result.current.start());
    expect(result.current.asking).toBe(false);
    expect(fs.files['athletes/paul/program.md']).toBe(old);
    expect(onChanged).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.checking).toBe(false));
    expect(result.current.replacing).toBe(true);
  });

  it('asks first when a split is already running, and writes nothing until confirmed', async () => {
    const old = planToProgram({ ...plan, name: 'Old' });
    const { result, fs, onChanged } = setup({ 'athletes/paul/program.md': old });
    await waitFor(() => expect(result.current.replacing).toBe(true));
    act(() => result.current.start());
    expect(result.current.asking).toBe(true);
    expect(fs.files['athletes/paul/program.md']).toBe(old);
    act(() => result.current.cancel());
    expect(result.current.asking).toBe(false);
    expect(onChanged).not.toHaveBeenCalled();
    act(() => result.current.start());
    await act(async () => result.current.confirm());
    await waitFor(() => expect(location.hash).toBe('#/today'));
    expect(fs.files['athletes/paul/program.md']).toBe(planToProgram(plan));
    expect(Object.keys(fs.files).some(f => f.includes('splits/'))).toBe(true); // the old one is kept
  });

  it('shows why it failed, keeps the draft and stays', async () => {
    const { result, store, onChanged } = setup();
    await waitFor(() => expect(result.current.checking).toBe(false));
    vi.spyOn(store, 'startSplit').mockRejectedValue(new Error('disk full'));
    await act(async () => result.current.start());
    await waitFor(() => expect(result.current.error).toBe('disk full'));
    expect(result.current.busy).toBe(false);
    expect(loadDraft()).not.toBeNull();
    expect(location.hash).toBe('#/build');
    expect(onChanged).not.toHaveBeenCalled();
  });
});
