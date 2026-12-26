import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { formatDate } from '../../../lib/dates';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { usePlanSessionState } from './usePlanSessionState';
import { useSplitInfoState } from './useSplitInfoState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
let files: Record<string, string>;
beforeEach(() => {
  const fs = memoryFs({ ...sampleFiles });
  files = fs.files;
  store = createFsStore(fs, exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});

async function setup() {
  const onDone = vi.fn();
  const r = renderHook(() => usePlanSessionState({ store, info: useSplitInfoState(store), units: 'metric', onDone }), {
    wrapper: queryWrapper(),
  });
  await waitFor(() => expect(r.result.current.sessions).toHaveLength(2));
  return { ...r, onDone };
}
const later = () => new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
const lastToast = () => vi.mocked(showToast).mock.calls.at(-1)!;

describe('usePlanSessionState', () => {
  it("lists the sessions and marks the rotation's next one", async () => {
    const { result } = await setup();
    expect(result.current.sessions).toEqual(['Pull A', 'Push A']);
    expect(result.current.sessions).toContain(result.current.next);
  });

  it('offers nothing when the split is paused', async () => {
    const path = 'athletes/sam/program.md';
    await store.setSplitStatus('sam', 'paused');
    expect(files[path]).toContain('paused');
    const r = renderHook(
      () => {
        const info = useSplitInfoState(store);
        return { info, ...usePlanSessionState({ store, info, units: 'metric', onDone: vi.fn() }) };
      },
      { wrapper: queryWrapper() },
    );
    await waitFor(() => expect(r.result.current.info).not.toBeNull());
    expect(r.result.current.sessions).toEqual([]);
  });

  it('plans the day in one call, says so, and Undo takes the plan off again', async () => {
    const { result, onDone } = await setup();
    const date = later();
    act(() => result.current.plan(date, 'Push A'));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect((await store.readLogs('sam'))[date]?.session).toBe('Push A');
    const [message, action] = lastToast();
    expect(message).toBe(`Push A planned for ${formatDate(date)}`);
    await act(async () => action?.run());
    expect((await store.readLogs('sam'))[date]).toBeUndefined();
    expect(lastToast()[0]).toBe(`Push A is off ${formatDate(date)} again`);
  });

  it('Undo leaves a plan that changed since', async () => {
    const { result } = await setup();
    const date = later();
    act(() => result.current.plan(date, 'Push A'));
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    const path = `athletes/sam/log/${date}.md`;
    files[path] += '\n## Notes\n- by hand\n';
    const [, action] = lastToast();
    await act(async () => action?.run());
    expect(files[path]).toContain('by hand');
    expect(lastToast()[0]).toBe("Couldn't take the plan back: that day changed since");
  });

  it('refuses a taken day and a day before today', async () => {
    const { result } = await setup();
    const date = later();
    act(() => result.current.plan(date, 'Push A'));
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    act(() => result.current.plan(date, 'Pull A'));
    await waitFor(() => expect(lastToast()[0]).toBe('That day already has a workout or a plan'));
    act(() => result.current.plan('2020-01-01', 'Pull A'));
    await waitFor(() => expect(lastToast()[0]).toBe('Pick today or a later day'));
  });

  it('writes once when tapped twice in one tick, and reports a throw', async () => {
    const { result, onDone } = await setup();
    const planned = vi.spyOn(store, 'planSession');
    act(() => {
      result.current.plan(later(), 'Push A');
      result.current.plan(later(), 'Push A');
    });
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(planned).toHaveBeenCalledTimes(1);
    planned.mockRejectedValueOnce(new Error('disk full'));
    act(() => result.current.plan('2099-01-01', 'Push A'));
    await waitFor(() => expect(lastToast()[0]).toBe("Couldn't plan the session"));
  });
});
