import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram, setSession } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { splitsFiles, withClient } from '../splitsTestKit';
import { useSplitsQuery } from '../useSplitsState';
import { useSessionActionsState } from './useSessionActionsState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../../toast', () => toast);

let store: WritableStore;
const onChanged = vi.fn();
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  onChanged.mockClear();
  toast.showToast.mockClear();
});
afterEach(cleanup);

/** Pull A with a second exercise, so there is something to move. */
async function ready() {
  await store.updateProgram('paul', md => {
    const pull = parseProgram(md).sessions[0]!;
    const slot = { exercise: 'Squat', sets: '3 x 5', rpe: '', notes: '' };
    return setSession(md, 'Pull A', {
      ...pull,
      sections: [{ ...pull.sections[0]!, slots: [...pull.sections[0]!.slots, slot] }],
    });
  });
  const hook = renderHook(
    () => {
      const query = useSplitsQuery(store);
      const session = query.data?.program.sessions.find(s => s.name === 'Pull A');
      return { session, actions: useSessionActionsState(store, query.data, session, onChanged, vi.fn()) };
    },
    { wrapper: withClient },
  );
  await waitFor(() => expect(hook.result.current.session?.sections[0]?.slots).toHaveLength(2));
  return hook;
}
const saved = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions[0]!;
const names = async () => (await saved()).sections[0]!.slots.map(s => s.exercise);

describe('useSessionActionsState', () => {
  it('moves an exercise and tells the screens', async () => {
    const { result } = await ready();
    await act(() => result.current.actions.move(0, 1));
    expect(await names()).toEqual(['Squat', 'Cable Curl']);
    expect(onChanged).toHaveBeenCalled();
  });

  it('removes an exercise, and Undo puts it back in the same place', async () => {
    const { result } = await ready();
    await act(() => result.current.actions.removeSlot(0, 0));
    expect(await names()).toEqual(['Squat']);
    const [text, action] = toast.showToast.mock.calls.at(-1) as [string, { run: () => void }];
    expect(text).toBe('Removed Cable Curl');
    await act(async () => action.run());
    await waitFor(async () => expect(await names()).toEqual(['Cable Curl', 'Squat']));
  });

  it('keeps the file and says why when a write fails', async () => {
    const { result } = await ready();
    store.updateProgram = () => Promise.reject(new Error('read-only'));
    await act(() => result.current.actions.move(0, 1));
    expect(result.current.actions.failure).toBe('Not saved: read-only');
    expect(await names()).toEqual(['Cable Curl', 'Squat']);
  });
});
