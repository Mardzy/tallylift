import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useSessionSwapState } from './useSessionSwapState';
import { useSplitInfoState } from './useSplitInfoState';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';
import { queryWrapper } from '../../../test/query-wrapper';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});
afterEach(() => {
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
});

function setup(date: string) {
  const onClose = vi.fn();
  const onDone = vi.fn();
  const r = renderHook(() => useSessionSwapState({ store, info: useSplitInfoState(store), date, onClose, onDone }), {
    wrapper: queryWrapper(),
  });
  return { ...r, onClose, onDone };
}

describe('useSessionSwapState', () => {
  it('lists the split sessions and marks the next one', async () => {
    const { result } = setup('2026-12-20');
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    expect(result.current.sessions.map(s => s.name)).toEqual(['Pull A', 'Push A']);
    expect(result.current.sessions.filter(s => s.next)).toHaveLength(1);
  });

  it('knows a day with logged sets has started', async () => {
    const { result } = setup('2026-12-11');
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    expect(result.current.started).toBe(false); // the day is planned, nothing logged
    const done = setup('2026-12-08');
    await waitFor(() => expect(done.result.current.started).toBe(true));
  });

  it('replaces a planned day with the chosen session, closes and says so', async () => {
    const { result, onClose, onDone } = setup('2026-12-11');
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    await result.current.choose('Push A');
    expect(onClose).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('Today is now Push A');
    expect(JSON.stringify(await store.readLogs('sam'))).toContain('Technogym Chest Fly');
  });

  it('brings the plan ahead for the chosen session to today (#878)', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-20T18:00:00') });
    const ahead = '---\ndate: 2026-12-22\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 15 x 8\n';
    await store.planSession('sam', '2026-12-22', ahead);
    const { result, onDone } = setup('2026-12-20');
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    await result.current.choose('Push A');
    expect(onDone).toHaveBeenCalled();
    const logs = await store.readLogs('sam');
    expect(logs['2026-12-22']).toBeUndefined();
    expect(logs['2026-12-20']?.session).toBe('Push A');
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/^Push A moved from .* to today$/));
    vi.useRealTimers();
  });

  it('tells you when the day already has sets, and changes nothing', async () => {
    const { result, onDone } = setup('2026-12-08');
    await waitFor(() => expect(result.current.started).toBe(true));
    await result.current.choose('Push A');
    expect(onDone).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith("Today already has logged sets, so it can't be swapped.");
  });
});
