import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseProgram } from '../../../lib/program';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { PROGRAM, splitsFiles, withClient } from './splitsTestKit';
import { useSplitsState } from './useSplitsState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  toast.showToast.mockClear();
});
afterEach(cleanup);

async function ready() {
  const hook = renderHook(() => useSplitsState({ store, back: '#/more' }), { wrapper: withClient });
  expect(hook.result.current.status).toBe('loading');
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return hook;
}
const program = async () => parseProgram((await store.readProgramMd('paul')) ?? '');

describe('useSplitsState', () => {
  it('reads the split, its sessions and the saved splits', async () => {
    const { result } = await ready();
    expect(result.current.program?.title).toBe('Two days');
    expect(result.current.program?.sessions.map(s => s.name)).toEqual(['Pull A', 'Push A']);
    expect(result.current.saved.map(s => s.file)).toEqual(['old-split.md']);
    expect(result.current.inactive).toBe(false);
  });

  it('has no split when the folder has no program file', async () => {
    store.readProgramMd = () => Promise.resolve(null);
    const { result } = await ready();
    expect(result.current.program).toBeNull();
    expect(result.current.inactive).toBe(false);
  });

  it('has no split when the program file is blank', async () => {
    store.readProgramMd = () => Promise.resolve('  \n');
    const { result } = await ready();
    expect(result.current.program).toBeNull();
  });

  it('says so when the file cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    const { result } = renderHook(() => useSplitsState({ store, back: null }), { wrapper: withClient });
    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current.loadError).toContain('disk gone');
  });

  it('asks before pausing, then pauses and tells the screens', async () => {
    const { result } = await ready();
    act(() => result.current.askPause());
    expect(result.current.confirming).toEqual({ kind: 'pause' });
    await act(() => result.current.setStatus('paused'));
    expect((await program()).status).toBe('paused');
    expect(result.current.confirming).toBeNull();
    expect(toast.showToast).toHaveBeenCalledWith('Split paused');
    await waitFor(() => expect(result.current.inactive).toBe(true));
  });

  it('ends and resumes the split', async () => {
    const { result } = await ready();
    await act(() => result.current.setStatus('ended'));
    expect((await program()).status).toBe('ended');
    await act(() => result.current.setStatus('active'));
    expect((await program()).status).toBe('active');
    expect(toast.showToast).toHaveBeenLastCalledWith('Split resumed');
  });

  it('uses a saved split, which moves the current one aside', async () => {
    const { result } = await ready();
    act(() => result.current.askUse('old-split.md'));
    expect(result.current.confirmingName).toBe('Old split');
    await act(() => result.current.activate('old-split.md'));
    expect((await program()).title).toBe('Old split');
    expect((await store.listSplits('paul')).map(s => s.file)).toHaveLength(1);
    expect(toast.showToast).toHaveBeenCalledWith('Split switched');
  });

  it('duplicates a saved split', async () => {
    const { result } = await ready();
    await act(() => result.current.duplicate('old-split.md'));
    expect(await store.listSplits('paul')).toHaveLength(2);
    expect(toast.showToast).toHaveBeenCalledWith('Split duplicated');
  });

  it('deletes a saved split and puts it back on Undo', async () => {
    const { result } = await ready();
    await act(() => result.current.remove('old-split.md'));
    expect(await store.listSplits('paul')).toHaveLength(0);
    const [, action] = toast.showToast.mock.calls.at(-1) as [string, { run: () => Promise<void> }];
    await act(() => action.run());
    expect(await store.listSplits('paul')).toHaveLength(1);
  });

  it('keeps the split and says why when a write fails', async () => {
    const { result } = await ready();
    store.setSplitStatus = () => Promise.reject(new Error('read-only'));
    await act(() => result.current.setStatus('paused'));
    expect(result.current.failure).toBe('Not saved: read-only');
    expect((await program()).status).toBe('active');
    expect(await store.readProgramMd('paul')).toBe(PROGRAM);
  });
});
