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
const planned = (date: string, extra = '') =>
  `---\ndate: ${date}\nsession: Push A\nstatus: planned\ncoach: keep me\n---\n\n## Plan\n- Bench press: 3x8 @ 60 kg\n${extra}`;
const file = (date: string) => `athletes/sam/log/${date}.md`;
const seed = (extra: Record<string, string> = {}) => {
  store = createFsStore(
    memoryFs({ ...sampleFiles, [file(iso(3))]: planned(iso(3)), ...extra }),
    exercises as ExerciseNames,
  );
};
beforeEach(() => {
  seed();
  vi.mocked(showToast).mockClear();
});

async function setup() {
  const onDone = vi.fn();
  const onClose = vi.fn();
  const r = renderHook(
    () => {
      const info = useSplitInfoState(store);
      return { info, ...useRemovePlanState({ store, info, onClose, onDone }) };
    },
    { wrapper: queryWrapper() },
  );
  await waitFor(() => expect(r.result.current.info).not.toBeNull());
  return { ...r, onDone, onClose };
}
const plan = { date: iso(3), session: 'Push A' };
const lastToast = () => vi.mocked(showToast).mock.calls.at(-1)!;
const text = (date: string) => store.readLogs('sam').then(logs => logs[date]);

describe('useRemovePlanState', () => {
  it('removes the plan, closes the sheet, and Undo puts the whole file back as it was', async () => {
    const { result, onDone, onClose } = await setup();
    act(() => result.current.remove(plan));
    await waitFor(() => expect(lastToast()[1]?.label).toBe('Undo'));
    expect(await text(iso(3))).toBeUndefined();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    await act(async () => void (await lastToast()[1]!.run()));
    expect(await text(iso(3))).toMatchObject({ status: 'planned' });
    expect(onDone).toHaveBeenCalledTimes(2);
    expect(lastToast()[0]).toMatch(/is back on/);
  });

  it('offers no Undo for a day that kept its file (cardio or notes stayed)', async () => {
    seed({ [file(iso(3))]: planned(iso(3), '\n## Cardio\n- Spin 45min\n') });
    const { result, onDone } = await setup();
    act(() => result.current.remove(plan));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(lastToast()[0]).toMatch(/removed from/);
    expect(lastToast()[1]).toBeUndefined();
    expect(await text(iso(3))).toBeDefined();
  });

  it('says the plan is gone when it is not there, and leaves the sheet and lists alone', async () => {
    const { result, onDone, onClose } = await setup();
    act(() => result.current.remove({ date: iso(9), session: 'Push A' }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('That plan is not there any more'));
    expect(onDone).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('says a plan with sets logged stays', async () => {
    const { result } = await setup();
    vi.spyOn(store, 'takePlan').mockResolvedValueOnce({ change: 'has_sets', restore: null });
    act(() => result.current.remove(plan));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('That plan already has sets logged, so it stays'));
  });

  it('says "couldn\'t" when the write throws, and can be tried again', async () => {
    const { result } = await setup();
    const taken = vi.spyOn(store, 'takePlan').mockRejectedValueOnce(new Error('disk full'));
    act(() => result.current.remove(plan));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith("Couldn't remove the plan"));
    taken.mockRestore();
    act(() => result.current.remove(plan));
    await waitFor(() => expect(lastToast()[1]?.label).toBe('Undo'));
  });

  it('says Undo failed when the day got a file meanwhile, or the write throws, and overwrites nothing', async () => {
    const { result } = await setup();
    act(() => result.current.remove(plan));
    await waitFor(() => expect(lastToast()[1]?.label).toBe('Undo'));
    const undo = lastToast()[1]!;
    await store.planSession('sam', iso(3), planned(iso(3), '- Squat: 3x5\n'));
    await act(async () => void (await undo.run()));
    expect(lastToast()[0]).toBe("Couldn't put the plan back: that day has a workout or a plan now");
    await expect(text(iso(3))).resolves.toBeDefined();
    vi.spyOn(store, 'planSession').mockRejectedValueOnce(new Error('disk full'));
    await act(async () => void (await undo.run()));
    expect(lastToast()[0]).toBe("Couldn't put the plan back: that day has a workout or a plan now");
  });

  it('removes once when tapped twice in one tick', async () => {
    const { result, onDone } = await setup();
    const spy = vi.spyOn(store, 'takePlan');
    act(() => {
      result.current.remove(plan);
      result.current.remove(plan);
    });
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
