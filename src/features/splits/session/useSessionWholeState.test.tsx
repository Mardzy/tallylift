import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { splitsFiles, withClient } from '../splitsTestKit';
import { useSessionActionsState } from './useSessionActionsState';
import { useSplitsQuery } from '../useSplitsState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../../toast', () => toast);

let store: WritableStore;
const closeAsk = vi.fn();
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  toast.showToast.mockClear();
  closeAsk.mockClear();
  location.hash = '#/splits/Pull%20A';
});
afterEach(cleanup);

async function ready(name: string) {
  const hook = renderHook(
    () => {
      const query = useSplitsQuery(store);
      const session = query.data?.program.sessions.find(s => s.name === name);
      return { session, actions: useSessionActionsState(store, query.data, session, closeAsk) };
    },
    { wrapper: withClient },
  );
  await waitFor(() => expect(hook.result.current.session).toBeDefined());
  return hook;
}
const sessionNames = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions.map(s => s.name);

describe('useSessionWholeState', () => {
  it('duplicates the session under a free name and opens the copy', async () => {
    const { result } = await ready('Pull A');
    await act(() => result.current.actions.duplicate());
    expect(await sessionNames()).toEqual(['Pull A', 'Push A', 'Pull A copy']);
    expect(location.hash).toBe('#/splits/Pull%20A%20copy');
    expect(toast.showToast).toHaveBeenCalledWith('Duplicated as Pull A copy');
  });

  it('deletes the session, goes to Splits, and Undo puts it back where it was', async () => {
    const { result } = await ready('Pull A');
    await act(() => result.current.actions.deleteSession());
    expect(closeAsk).toHaveBeenCalled();
    expect(await sessionNames()).toEqual(['Push A']);
    expect(parseProgram((await store.readProgramMd('paul')) ?? '').rotation).not.toContain('Pull A');
    expect(location.hash).toBe('#/splits');
    const [text, action] = toast.showToast.mock.calls.at(-1) as [string, { run: () => void }];
    expect(text).toBe('Deleted Pull A');
    await act(async () => action.run());
    await waitFor(async () => expect(await sessionNames()).toEqual(['Pull A', 'Push A']));
    expect(parseProgram((await store.readProgramMd('paul')) ?? '').rotation).toContain('Pull A');
  });
});
