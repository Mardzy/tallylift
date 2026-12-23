import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { setSettings } from '../../../shared/settings';
import { splitsFiles, withClient } from '../splitsTestKit';
import { useSessionFormState } from './useSessionFormState';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
});
afterEach(cleanup);

const setup = (name: string | null) =>
  renderHook(() => useSessionFormState({ store, name, onChanged: vi.fn() }), { wrapper: withClient });
const sessions = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions;

describe('useSessionFormState', () => {
  it('is ready for a new session, with Splits as its parent', async () => {
    const { result } = setup(null);
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.adding).toBe(true);
    expect(result.current.parent).toBe('#/splits');
  });

  it('is ready for an existing session, with the session as its parent', async () => {
    const { result } = setup('Pull A');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.adding).toBe(false);
    expect(result.current.parent).toBe('#/splits/Pull%20A');
  });

  it('says a session is missing when there is none of that name', async () => {
    const { result } = setup('Legs');
    await waitFor(() => expect(result.current.status).toBe('missing'));
  });

  it('says so when the file cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    const { result } = setup(null);
    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current.loadError).toContain('disk gone');
  });

  it('keeps the file when the save fails, and says why', async () => {
    const { result } = setup('Pull A');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    store.updateProgram = () => Promise.reject(new Error('read-only'));
    await act(async () => result.current.submit());
    await waitFor(() => expect(result.current.failure).toBe('Not saved: read-only'));
    expect((await sessions()).map(s => s.name)).toEqual(['Pull A', 'Push A']);
  });
});
