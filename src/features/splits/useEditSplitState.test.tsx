import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseProgram } from '../../../lib/program';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { setSettings } from '../../shared/settings';
import { splitsFiles, withClient } from './splitsTestKit';
import { useEditSplitState } from './useEditSplitState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
const onChanged = vi.fn();
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  onChanged.mockClear();
});
afterEach(cleanup);

async function ready() {
  const hook = renderHook(() => useEditSplitState({ store, onChanged }), { wrapper: withClient });
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  await waitFor(() => expect(hook.result.current.rotation).toEqual(['Pull A', 'Push A']));
  return hook;
}
const saved = async () => parseProgram((await store.readProgramMd('paul')) ?? '');

describe('useEditSplitState', () => {
  it('starts from the saved rotation and session order', async () => {
    const { result } = await ready();
    expect(result.current.order).toEqual(['Pull A', 'Push A']);
  });

  it('says so when the file cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    const { result } = renderHook(() => useEditSplitState({ store, onChanged }), { wrapper: withClient });
    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current.loadError).toContain('disk gone');
  });

  it('moves a session in the order', async () => {
    const { result } = await ready();
    act(() => result.current.moveSession(1, -1));
    expect(result.current.order).toEqual(['Push A', 'Pull A']);
  });

  it('saves the rotation and the order together', async () => {
    const { result } = await ready();
    act(() => result.current.setRotation(['Push A', 'Pull A', 'Push A']));
    act(() => result.current.moveSession(1, -1));
    await act(async () => result.current.submit());
    await waitFor(async () => expect((await saved()).rotation).toEqual(['Push A', 'Pull A', 'Push A']));
    expect((await saved()).sessions.map(s => s.name)).toEqual(['Push A', 'Pull A']);
    expect((await saved()).title).toBe('Two days');
    expect(onChanged).toHaveBeenCalled();
  });

  it('keeps the file when a save fails, and says why', async () => {
    const { result } = await ready();
    act(() => result.current.setRotation(['Push A']));
    store.updateProgram = () => Promise.reject(new Error('read-only'));
    await act(async () => result.current.submit());
    await waitFor(() => expect(result.current.failure).toBe('Not saved: read-only'));
    expect((await saved()).rotation).toEqual(['Pull A', 'Push A']);
  });
});
