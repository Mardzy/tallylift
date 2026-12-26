import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useSplitActionsState } from './useSplitActionsState';
import { useSplitInfoState } from './useSplitInfoState';
import { queryWrapper } from '../../../test/query-wrapper';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
});

const text = '---\ndate: 2026-12-20\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Technogym Chest Fly: 2 x 8\n';

afterEach(() => vi.useRealTimers());

describe('useSplitActionsState', () => {
  it('writes the proposed day on Start, then reads again', async () => {
    const reset = vi.fn();
    const { result } = renderHook(
      () =>
        useSplitActionsState({
          store,
          split: useSplitInfoState(store),
          proposal: { date: '2026-12-20', text },
          reset,
        }),
      { wrapper: queryWrapper() },
    );
    await waitFor(() => expect(result.current).toBeDefined());
    await new Promise(r => setTimeout(r, 20));
    await act(async () => result.current.start());
    await waitFor(() => expect(reset).toHaveBeenCalled());
    expect(Object.keys(await store.readLogs('sam'))).toContain('2026-12-20');
    expect(result.current.busy).toBe(false);
  });

  it('moves the plan ahead for that session to today instead of writing a new day (#878)', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T18:00:00') });
    const ahead = text.replace('2026-12-20', '2026-12-22').replace('2 x 8', '3 x 9');
    await store.planSession('sam', '2026-12-22', ahead);
    const reset = vi.fn();
    const { result } = renderHook(
      () =>
        useSplitActionsState({
          store,
          split: useSplitInfoState(store),
          proposal: { date: '2026-12-20', text },
          reset,
        }),
      { wrapper: queryWrapper() },
    );
    await new Promise(r => setTimeout(r, 20));
    await act(async () => result.current.start());
    await waitFor(() => expect(reset).toHaveBeenCalled());
    const logs = await store.readLogs('sam');
    expect(logs['2026-12-22']).toBeUndefined();
    expect(logs['2026-12-20']?.plan[0]?.sets).toEqual([{ load: '3', reps: '9' }]);
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/^Push A moved from .* to today$/));
  });

  it('puts a paused split back to active on Resume', async () => {
    await store.setSplitStatus('sam', 'paused');
    const reset = vi.fn();
    const { result } = renderHook(
      () => useSplitActionsState({ store, split: useSplitInfoState(store), proposal: null, reset }),
      { wrapper: queryWrapper() },
    );
    await new Promise(r => setTimeout(r, 20));
    await act(async () => result.current.resume());
    await waitFor(() => expect(reset).toHaveBeenCalled());
    expect(await store.readProgramMd('sam')).not.toMatch(/status:\s*paused/i);
  });
});
