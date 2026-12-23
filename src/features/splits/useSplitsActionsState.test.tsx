import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { parseProgram } from '../../../lib/program';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { splitsFiles, withClient } from './splitsTestKit';
import { useSplitsQuery } from './useSplitsState';
import { useSplitsActionsState } from './useSplitsActionsState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

let store: WritableStore;
const done = vi.fn();
const onChanged = vi.fn();
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  done.mockClear();
  onChanged.mockClear();
  toast.showToast.mockClear();
});
afterEach(cleanup);

async function ready() {
  const hook = renderHook(
    () => {
      const query = useSplitsQuery(store);
      return useSplitsActionsState(store, query.data, onChanged, done);
    },
    { wrapper: withClient },
  );
  await waitFor(() => expect(hook.result.current.setStatus).toBeTypeOf('function'));
  // The data arrives a moment after the hook mounts: wait until an action can find it.
  await waitFor(async () => {
    await act(() => hook.result.current.setStatus('active'));
    expect(onChanged).toHaveBeenCalled();
  });
  onChanged.mockClear();
  toast.showToast.mockClear();
  done.mockClear();
  return hook;
}

describe('useSplitsActionsState', () => {
  it('closes the open question before it writes', async () => {
    const { result } = await ready();
    await act(() => result.current.setStatus('paused'));
    expect(done).toHaveBeenCalled();
    expect(parseProgram((await store.readProgramMd('paul')) ?? '').status).toBe('paused');
  });

  it('clears an earlier failure when the next write works', async () => {
    const { result } = await ready();
    const write = store.setSplitStatus;
    store.setSplitStatus = () => Promise.reject(new Error('read-only'));
    await act(() => result.current.setStatus('paused'));
    expect(result.current.failure).toBe('Not saved: read-only');
    store.setSplitStatus = write;
    await act(() => result.current.setStatus('paused'));
    expect(result.current.failure).toBeNull();
  });

  it('puts a deleted saved split back on Undo, and says so when that fails', async () => {
    const { result } = await ready();
    await act(() => result.current.remove('old-split.md'));
    const [, action] = toast.showToast.mock.calls.at(-1) as [string, { run: () => Promise<void> }];
    store.restoreSplit = () => Promise.reject(new Error('disk full'));
    await act(() => action.run());
    expect(result.current.failure).toBe('Not saved: disk full');
  });
});
