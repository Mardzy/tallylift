import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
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
    ({ open }) =>
      usePlanSessionState({ open, store, info: useSplitInfoState(store), units: 'metric', onClose, onDone }),
    { wrapper: queryWrapper(), initialProps: { open: true } },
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

  it('clears the error when the day or the session changes', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('dateMissing'));
    act(() => result.current.changeDate(later()));
    expect(result.current.error).toBeNull();
    act(() => result.current.changeDate('2020-01-01'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('past'));
    act(() => result.current.changeSession('Pull A'));
    expect(result.current.error).toBeNull();
  });

  it('forgets the day, session and error when the sheet closes', async () => {
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    act(() => {
      result.current.changeDate('2020-01-01');
      result.current.changeSession('Pull A');
    });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('past'));
    rerender({ open: false });
    expect(result.current.date).toBe('');
    expect(result.current.error).toBeNull();
    expect(result.current.session).toBe('Push A');
  });

  it('writes once when Plan it is tapped twice in one tick', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    act(() => result.current.changeDate(later()));
    const planned = vi.spyOn(store, 'planSession');
    act(() => {
      result.current.save();
      result.current.save();
    });
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(planned).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
  });

  it('says so when the write throws: a stale day, or anything else', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBe(2));
    act(() => result.current.changeDate(later()));
    const planned = vi.spyOn(store, 'planSession').mockRejectedValueOnce(new StaleLogError('a/log/x.md', 'Row'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('stale'));
    planned.mockRejectedValueOnce(new Error('disk full'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('other'));
    expect(result.current.busy).toBe(false);
    expect(onDone).not.toHaveBeenCalled();
  });
});
