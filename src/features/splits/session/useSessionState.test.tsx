import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { setSettings } from '../../../shared/settings';
import { splitsFiles, withClient } from '../splitsTestKit';
import { useSessionState } from './useSessionState';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
});
afterEach(cleanup);

const setup = (name: string) =>
  renderHook(() => useSessionState({ store, name, onChanged: vi.fn() }), { wrapper: withClient });

describe('useSessionState', () => {
  it('reads the session and its exercises in order', async () => {
    const { result } = setup('Pull A');
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.session?.name).toBe('Pull A');
    expect(result.current.slots.map(s => s.slot.exercise)).toEqual(['Cable Curl']);
  });

  it('says a session is missing when the split has none of that name', async () => {
    const { result } = setup('Legs');
    await waitFor(() => expect(result.current.status).toBe('missing'));
    expect(result.current.slots).toEqual([]);
  });

  it('says so when the file cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    const { result } = setup('Pull A');
    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current.loadError).toContain('disk gone');
  });

  it('asks before deleting, and can be cancelled', async () => {
    const { result } = setup('Pull A');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.askDelete());
    expect(result.current.asking).toBe(true);
    act(() => result.current.cancelDelete());
    expect(result.current.asking).toBe(false);
  });
});
