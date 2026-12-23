import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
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
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});

function setup() {
  const onClose = vi.fn();
  const onDone = vi.fn();
  const r = renderHook(
    () => usePlanSessionState({ store, info: useSplitInfoState(store), units: 'metric', onClose, onDone }),
    {
      wrapper: queryWrapper(),
    },
  );
  return { ...r, onClose, onDone };
}
const later = () => new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

describe('usePlanSessionState', () => {
  it("lists the sessions and starts on the rotation's next one", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.sessions).toEqual(['Pull A', 'Push A']));
    expect(result.current.sessions).toContain(result.current.session);
  });

  it('wants a day first', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('dateMissing'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('plans the picked session, then closes and says so; a second plan on that day is refused', async () => {
    const { result, onClose, onDone } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    const date = later();
    act(() => {
      result.current.changeDate(date);
      result.current.changeSession('Push A');
    });
    act(() => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledOnce();
    expect((await store.readLogs('sam'))[date]?.status).toBe('planned');
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('taken'));
  });

  it('refuses a day before today', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    act(() => result.current.changeDate('2020-01-01'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('past'));
  });
});
