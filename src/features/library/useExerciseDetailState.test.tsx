import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { useExerciseDetailState } from './useExerciseDetailState';

const toast = vi.hoisted(() => vi.fn());
vi.mock('../../toast', () => ({ showToast: toast }));

let store: WritableStore;
beforeEach(() => {
  toast.mockReset();
  window.location.hash = '#/exercises/x';
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(cleanup);

async function setup(id: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useExerciseDetailState({ store, id, back: '#/exercises' }), { wrapper });
  expect(hook.result.current.status).toBe('loading');
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return hook.result;
}

const custom = { name: 'Temp Move', kit: '', side: '' as const, custom: true };

describe('useExerciseDetailState', () => {
  it('reads an exercise with its best set and recent days', async () => {
    const r = await setup('Cable Curl');
    expect(r.current.exercise?.name).toBe('Cable Curl');
    expect(r.current.history.best).toEqual({ set: '20 × 9', date: '2026-12-08' });
    expect(r.current.rule).toBe('builtin');
    expect(r.current.back).toBe('#/exercises');
  });

  it('has no exercise for an unknown id', async () => {
    const r = await setup('Nope');
    expect(r.current.exercise).toBeUndefined();
  });

  it('archives after asking, with an Undo that restores it; Restore needs no asking', async () => {
    const r = await setup('Leg Press');
    act(() => r.current.askArchive());
    expect(r.current.confirming).toBe('archive');
    act(() => r.current.cancelConfirm());
    expect(r.current.confirming).toBeNull();
    expect(toast).not.toHaveBeenCalled();
    act(() => r.current.askArchive());
    act(() => r.current.confirm());
    await waitFor(() => expect(r.current.exercise?.archived).toBe(true));
    expect(toast).toHaveBeenCalledWith('Archived Leg Press', expect.objectContaining({ label: 'Undo' }));
    await act(async () => toast.mock.calls[0]![1].run());
    await waitFor(() => expect(r.current.exercise?.archived).not.toBe(true));
    act(() => r.current.askArchive());
    act(() => r.current.confirm());
    await waitFor(() => expect(r.current.exercise?.archived).toBe(true));
    act(() => r.current.restore());
    await waitFor(() => expect(r.current.exercise?.archived).toBe(false));
    expect(toast).toHaveBeenLastCalledWith('Restored Leg Press', expect.anything());
  });

  it('deletes only an unused custom exercise, after asking, and goes to the list with an Undo', async () => {
    await store.saveExercise('Temp Move', custom);
    const r = await setup('Temp Move');
    expect(r.current.rule).toBe('free');
    act(() => r.current.askDelete());
    expect(r.current.confirming).toBe('delete');
    act(() => r.current.cancelConfirm());
    expect(r.current.confirming).toBeNull();
    act(() => r.current.askDelete());
    act(() => r.current.confirm());
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Deleted Temp Move', expect.anything()));
    expect(window.location.hash).toBe('#/exercises');
    expect((await store.readExerciseNames())['Temp Move']).toBeUndefined();
    await act(async () => toast.mock.calls[0]![1].run());
    expect((await store.readExerciseNames())['Temp Move']?.name).toBe('Temp Move');
  });

  it('refuses to delete a built-in exercise', async () => {
    const r = await setup('Leg Press');
    act(() => r.current.askDelete());
    act(() => r.current.confirm());
    await Promise.resolve();
    expect(toast).not.toHaveBeenCalled();
    expect((await store.readExerciseNames())['Leg Press']).toBeDefined();
  });

  it('says so when a save fails, and shows no toast', async () => {
    const r = await setup('Leg Press');
    store.saveExercise = () => Promise.reject(new Error('disk full'));
    act(() => r.current.askArchive());
    act(() => r.current.confirm());
    await waitFor(() => expect(r.current.failure).toBe('Not saved: disk full'));
    expect(toast).not.toHaveBeenCalled();
  });
});
