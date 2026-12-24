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
import { useChangeSessionState } from './useChangeSessionState';
import { useSplitInfoState } from './useSplitInfoState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
let files: Record<string, string>;
const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const planned = (date: string) =>
  `---\ndate: ${date}\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Bench press: 3x8 @ 60 kg\n\n## Cardio\n- Spin 30min\n`;
beforeEach(() => {
  const fs = memoryFs({ ...sampleFiles, [`athletes/sam/log/${iso(3)}.md`]: planned(iso(3)) });
  files = fs.files;
  store = createFsStore(fs, exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});

function setup() {
  const onDone = vi.fn();
  const onClose = vi.fn();
  const r = renderHook(
    ({ open }) =>
      useChangeSessionState({ open, store, info: useSplitInfoState(store), units: 'metric', onClose, onDone }),
    { wrapper: queryWrapper(), initialProps: { open: true } },
  );
  return { ...r, onDone, onClose };
}
const plan = () => ({ date: iso(3), session: 'Push A' });

describe('useChangeSessionState', () => {
  it('lists the split sessions with exercises, and starts on the planned one', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBeGreaterThan(1));
    act(() => result.current.start(plan()));
    expect(result.current.session).toBe('Push A');
  });

  it('changes the session, keeps the cardio, says so and offers Undo that puts the old one back', async () => {
    const { result, onDone, onClose } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBeGreaterThan(1));
    act(() => result.current.start(plan()));
    act(() => result.current.choose('Pull A'));
    await waitFor(() => expect(result.current.session).toBe('Pull A'));
    act(() => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    let logs = await store.readLogs('sam');
    expect(logs[iso(3)]?.session).toBe('Pull A');
    expect(logs[iso(3)]?.activities).toHaveLength(1);
    expect(result.current.plan).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
    const [message, action] = vi.mocked(showToast).mock.calls[0]!;
    expect(message).toBe(`Pull A planned for ${formatDate(iso(3))}`);
    await act(async () => action?.run());
    logs = await store.readLogs('sam');
    expect(logs[iso(3)]?.session).toBe('Push A');
    // Exactly what was there, not a plan made again: the coach's hand-written load (60 kg) is back.
    expect(files[`athletes/sam/log/${iso(3)}.md`]).toBe(planned(iso(3)));
    expect(showToast).toHaveBeenLastCalledWith(`Push A is back on ${formatDate(iso(3))}`);
  });

  it('does not "change" to the session already planned', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBeGreaterThan(1));
    act(() => result.current.start(plan()));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('same'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('says a plan with sets stays, and that a vanished plan is gone', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBeGreaterThan(1));
    act(() => result.current.start(plan()));
    act(() => result.current.choose('Pull A'));
    vi.spyOn(store, 'changePlan').mockResolvedValueOnce({ change: 'has_sets', previous: null });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('started'));
    act(() => result.current.start({ date: iso(9), session: 'Push A' }));
    act(() => result.current.choose('Pull A'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('gone'));
    act(() => result.current.choose('Push A'));
    expect(result.current.error).toBeNull();
  });

  it('forgets a half-done change when the sheet closes', async () => {
    const { result, rerender } = setup();
    act(() => result.current.start(plan()));
    rerender({ open: false });
    expect(result.current.plan).toBeNull();
  });

  it('Undo leaves a day alone that was changed to another session after this change', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBeGreaterThan(1));
    act(() => result.current.start(plan()));
    act(() => result.current.choose('Pull A'));
    act(() => result.current.save());
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    const [, action] = vi.mocked(showToast).mock.calls[0]!;
    const path = `athletes/sam/log/${iso(3)}.md`;
    const elsewhere = files[path]!.replace('session: Pull A', 'session: Leg Day');
    files[path] = elsewhere; // the coach moved it on meanwhile
    await act(async () => action?.run());
    expect(files[path]).toBe(elsewhere);
    expect(showToast).toHaveBeenLastCalledWith('That day changed elsewhere. Close this and try again');
  });

  it('refuses a change when the day no longer has the session the page showed', async () => {
    const { result, onDone } = setup();
    await waitFor(() => expect(result.current.sessions.length).toBeGreaterThan(1));
    const path = `athletes/sam/log/${iso(3)}.md`;
    files[path] = files[path]!.replace('session: Push A', 'session: Pull A'); // changed elsewhere
    act(() => result.current.start(plan()));
    act(() => result.current.choose('Pull A'));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.error).toBe('stale'));
    expect(onDone).not.toHaveBeenCalled();
    expect(files[path]).toContain('session: Pull A');
  });
});
