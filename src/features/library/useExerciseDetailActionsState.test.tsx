import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseDisplay, ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { useExerciseDetailActionsState } from './useExerciseDetailActionsState';

const toast = vi.hoisted(() => vi.fn());
vi.mock('../../toast', () => ({ showToast: toast }));

const exercise: ExerciseDisplay = { name: 'Leg Press', kit: '', side: '' };
let store: WritableStore;
beforeEach(() => {
  toast.mockReset();
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});
afterEach(cleanup);

function setup(rule: 'builtin' | 'used' | 'free' = 'builtin') {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useExerciseDetailActionsState({ store, id: 'Leg Press', exercise, rule }), { wrapper })
    .result;
}

describe('useExerciseDetailActionsState', () => {
  it('asks first, and cancelling asks no more', () => {
    const r = setup();
    expect(r.current.confirming).toBeNull();
    act(() => r.current.askDelete());
    expect(r.current.confirming).toBe('delete');
    act(() => r.current.askArchive());
    expect(r.current.confirming).toBe('archive');
    act(() => r.current.cancelConfirm());
    expect(r.current.confirming).toBeNull();
  });

  it('shows the failure when an archive does not save, and no toast', async () => {
    const r = setup();
    store.saveExercise = () => Promise.reject(new Error('disk full'));
    act(() => r.current.askArchive());
    act(() => r.current.confirm());
    await waitFor(() => expect(r.current.failure).toBe('Not saved: disk full'));
    expect(r.current.confirming).toBeNull();
    expect(toast).not.toHaveBeenCalled();
  });

  it('shows the failure when an Undo does not save', async () => {
    const r = setup();
    act(() => r.current.restore());
    await waitFor(() => expect(toast).toHaveBeenCalled());
    store.saveExercise = () => Promise.reject(new Error('locked'));
    await act(async () => toast.mock.calls[0]![1].run());
    expect(r.current.failure).toBe('Not saved: locked');
  });

  it('does not delete unless the rule says free', async () => {
    const r = setup('used');
    act(() => r.current.askDelete());
    act(() => r.current.confirm());
    await Promise.resolve();
    expect(toast).not.toHaveBeenCalled();
    expect((await store.readExerciseNames())['Leg Press']).toBeDefined();
  });
});
