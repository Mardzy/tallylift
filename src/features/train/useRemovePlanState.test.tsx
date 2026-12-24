import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useRemovePlanState } from './useRemovePlanState';
import { useSplitInfoState } from './useSplitInfoState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const planned = (date: string) =>
  `---\ndate: ${date}\nsession: Push A\nstatus: planned\ncoach: keep me\n---\n\n## Plan\n- Bench press: 3x8 @ 60 kg\n\n## Notes\n`;
beforeEach(() => {
  store = createFsStore(
    memoryFs({ ...sampleFiles, [`athletes/sam/log/${iso(3)}.md`]: planned(iso(3)) }),
    exercises as ExerciseNames,
  );
  vi.mocked(showToast).mockClear();
});

function setup() {
  const onDone = vi.fn();
  const onClose = vi.fn();
  const r = renderHook(
    () => useRemovePlanState({ store, info: useSplitInfoState(store), units: 'metric', onClose, onDone }),
    { wrapper: queryWrapper() },
  );
  return { ...r, onDone, onClose };
}
const plan = { date: iso(3), session: 'Push A' };
const action = () => vi.mocked(showToast).mock.calls.at(-1)?.[1];

describe('useRemovePlanState', () => {
  it('removes the plan, and Undo puts the whole file back as it was', async () => {
    const { result, onDone, onClose } = setup();
    await waitFor(() => expect(store.readLogs('sam')).resolves.toBeDefined());
    const before = await store.readPlanText('sam', iso(3));
    await waitFor(() => expect(result.current.remove).toBeDefined());
    await new Promise(r => setTimeout(r, 50));
    act(() => result.current.remove(plan));
    await waitFor(() => expect(action()?.label).toBe('Undo'));
    expect((await store.readLogs('sam'))[iso(3)]).toBeUndefined();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    await act(async () => void (await action()!.run()));
    expect(await store.readPlanText('sam', iso(3))).toBe(before);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('says the plan is gone when it is not there, with no Undo', async () => {
    const { result, onDone } = setup();
    await new Promise(r => setTimeout(r, 50));
    act(() => result.current.remove({ date: iso(9), session: 'Push A' }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('That plan is not there any more'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('says Undo failed when the day got a file meanwhile', async () => {
    const { result } = setup();
    await new Promise(r => setTimeout(r, 50));
    act(() => result.current.remove(plan));
    await waitFor(() => expect(action()?.label).toBe('Undo'));
    await store.planSession('sam', iso(3), planned(iso(3)));
    await act(async () => void (await action()!.run()));
    expect(showToast).toHaveBeenLastCalledWith("Couldn't put the plan back. Plan it again from Plan a session");
  });

  it('removes once when tapped twice in one tick', async () => {
    const { result, onDone } = setup();
    await new Promise(r => setTimeout(r, 50));
    const spy = vi.spyOn(store, 'removePlan');
    act(() => {
      result.current.remove(plan);
      result.current.remove(plan);
    });
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
