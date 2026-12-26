import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { formatDate } from '../../../lib/dates';
import { createFsStore, StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useMovePlanState } from './useMovePlanState';
import { useSplitInfoState } from './useSplitInfoState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const planned = (date: string) =>
  `---\ndate: ${date}\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Bench press: 3x8 @ 60 kg\n`;
beforeEach(() => {
  store = createFsStore(
    memoryFs({
      ...sampleFiles,
      [`athletes/sam/log/${iso(3)}.md`]: planned(iso(3)),
      [`athletes/sam/log/${iso(4)}.md`]: planned(iso(4)),
    }),
    exercises as ExerciseNames,
  );
  vi.mocked(showToast).mockClear();
});

function setup() {
  const onDone = vi.fn();
  const onMoved = vi.fn();
  const r = renderHook(
    () => useMovePlanState({ store, info: useSplitInfoState(store), units: 'metric', onDone, onMoved }),
    { wrapper: queryWrapper() },
  );
  return { ...r, onDone, onMoved };
}
const plan = () => ({ date: iso(3), session: 'Push A' });

describe('useMovePlanState', () => {
  it('moves the plan to the new day, says so and tells Train', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(store.readLogs('sam')).resolves.toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(6)));
    await waitFor(() => expect(result.current.date).toBe(iso(6)));
    act(() => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    const logs = await store.readLogs('sam');
    expect(logs[iso(6)]?.status).toBe('planned');
    expect(logs[iso(3)]).toBeUndefined();
    expect(vi.mocked(showToast).mock.calls[0]![0]).toBe(`Push A moved to ${formatDate(iso(6))}`);
    expect(result.current.plan).toBeNull();
  });

  it('offers Undo that puts the plan back on its old day, and follows it there', async () => {
    const { result, onMoved } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(6)));
    act(() => result.current.save());
    await waitFor(() => expect(onMoved).toHaveBeenLastCalledWith(iso(6)));
    const [, action] = vi.mocked(showToast).mock.calls[0]!;
    await act(async () => action?.run());
    const logs = await store.readLogs('sam');
    expect(logs[iso(3)]?.status).toBe('planned');
    expect(logs[iso(6)]).toBeUndefined();
    expect(onMoved).toHaveBeenLastCalledWith(iso(3));
    expect(showToast).toHaveBeenLastCalledWith(`Push A is back on ${formatDate(iso(3))}`);
  });

  it('says Undo could not move back when the old day was filled meanwhile', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(6)));
    act(() => result.current.save());
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    await store.planSession('sam', iso(3), planned(iso(3)));
    const [, action] = vi.mocked(showToast).mock.calls[0]!;
    await act(async () => action?.run());
    expect((await store.readLogs('sam'))[iso(6)]?.status).toBe('planned');
    expect(showToast).toHaveBeenLastCalledWith("Couldn't move the plan back: that day has a workout or a plan now");
  });

  it('wants a day, and refuses a day before today or one that is taken', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('dateMissing'));
    act(() => result.current.changeDate('2020-01-01'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('past'));
    act(() => result.current.changeDate(iso(4)));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('taken'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('says the plan is already on that day instead of "moving" it there', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(3)));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('sameDay'));
    expect(onDone).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });

  it('says a plan with sets logged stays on its day', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(6)));
    vi.spyOn(store, 'movePlan').mockResolvedValueOnce('has_sets');
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('started'));
    vi.spyOn(store, 'movePlan').mockResolvedValueOnce('has_other');
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('started'));
  });

  it('says so when the plan is gone, and clears the error on a new day', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start({ date: iso(9), session: 'Push A' }));
    act(() => result.current.changeDate(iso(10)));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('gone'));
    act(() => result.current.changeDate(iso(11)));
    expect(result.current.error).toBeNull();
  });

  it('writes once when tapped twice in one tick, and reports a throw', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(6)));
    const moved = vi.spyOn(store, 'movePlan');
    act(() => {
      result.current.save();
      result.current.save();
    });
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(moved).toHaveBeenCalledTimes(1);
    act(() => result.current.start(plan()));
    act(() => result.current.changeDate(iso(7)));
    moved.mockRejectedValueOnce(new StaleLogError('a/log/x.md', 'Row'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('stale'));
    moved.mockRejectedValueOnce(new Error('disk full'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('other'));
    expect(result.current.busy).toBe(false);
  });

  it('forgets the plan and error on Cancel', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.save).toBeDefined());
    act(() => result.current.start(plan()));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('dateMissing'));
    act(() => result.current.cancel());
    expect(result.current.plan).toBeNull();
    expect(result.current.error).toBeNull();
  });
});
