import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useSplitInfoState } from './useSplitInfoState';
import { useWeeksState } from './useWeeksState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
let files: Record<string, string>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T09:00:00') });
  const fs = memoryFs({ ...sampleFiles });
  files = fs.files;
  store = createFsStore(fs, exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});
afterEach(() => void vi.useRealTimers());

const logs = () =>
  Object.keys(files)
    .filter(f => f.includes('/log/'))
    .sort();
const lastToast = () => vi.mocked(showToast).mock.calls.at(-1)!;

async function setup() {
  const onDone = vi.fn();
  const r = renderHook(() => useWeeksState({ store, info: useSplitInfoState(store), units: 'metric', onDone }), {
    wrapper: queryWrapper(),
  });
  await waitFor(() => expect(r.result.current.sessions).toHaveLength(2));
  return { ...r, onDone };
}

describe('useWeeksState', () => {
  it('starts with the session after the last plan, Mon Wed Fri for 4 weeks', async () => {
    const { result } = await setup();
    act(() => result.current.open('2026-12-14'));
    expect(result.current.first).toBe('Push A');
    expect(result.current.weekdays).toEqual([1, 3, 5]);
    expect(result.current.plans).toHaveLength(12);
    expect(result.current.plans[0]).toEqual({ date: '2026-12-14', session: 'Push A' });
  });

  it('follows the days, the length and the first session picked', async () => {
    const { result } = await setup();
    act(() => result.current.open('2026-12-14'));
    act(() => {
      result.current.toggle(3);
      result.current.toggle(5);
      result.current.setWeeks(2);
      result.current.setFirst('Pull A');
    });
    expect(result.current.plans).toEqual([
      { date: '2026-12-14', session: 'Pull A' },
      { date: '2026-12-21', session: 'Push A' },
    ]);
  });

  it('writes what it previewed once, and one Undo takes back exactly that', async () => {
    const { result } = await setup();
    const before = logs();
    act(() => result.current.open('2026-12-14'));
    act(() => {
      result.current.save();
      result.current.save();
    });
    await waitFor(() => expect(result.current.busy).toBe(false));
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    expect(lastToast()[0]).toBe('12 sessions planned');
    expect(logs()).toHaveLength(before.length + 12);
    expect(result.current.start).toBeNull();
    await act(async () => lastToast()[1]?.run());
    expect(logs()).toEqual(before);
    expect(lastToast()[0]).toBe('12 removed');
  });

  it('keeps a day changed since when undoing', async () => {
    const { result } = await setup();
    act(() => result.current.open('2026-12-14'));
    act(() => result.current.save());
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    files['athletes/sam/log/2026-12-14.md'] += '\n## Notes\n- by hand\n';
    await act(async () => lastToast()[1]?.run());
    expect(files['athletes/sam/log/2026-12-14.md']).toContain('by hand');
    expect(lastToast()[0]).toBe('11 removed, 1 changed since and kept');
  });

  it('offers Undo for what was written when a write throws partway', async () => {
    const { result } = await setup();
    const real = store.planSession.bind(store);
    vi.spyOn(store, 'planSession').mockImplementationOnce(real).mockRejectedValueOnce(new Error('disk full'));
    const before = logs();
    act(() => result.current.open('2026-12-14'));
    act(() => result.current.save());
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    expect(lastToast()[0]).toMatch(/^Couldn't plan every day/);
    expect(logs()).toHaveLength(before.length + 1);
    await act(async () => lastToast()[1]?.run());
    expect(logs()).toEqual(before);
  });
});
