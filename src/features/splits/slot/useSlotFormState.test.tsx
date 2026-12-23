import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { setSettings } from '../../../shared/settings';
import { splitsFiles, withClient } from '../splitsTestKit';
import { useSlotFormState } from './useSlotFormState';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
});
afterEach(cleanup);

const setup = (session: string, slot: string) =>
  renderHook(() => useSlotFormState({ store, session, slot, onChanged: vi.fn() }), { wrapper: withClient });
const slots = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions[0]!.sections[0]!.slots;

describe('useSlotFormState', () => {
  it('is an add for new-0, with the session as its parent and exercises to choose from', async () => {
    const { result } = setup('Pull A', 'new-0');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.adding).toBe(true);
    expect(result.current.parent).toBe('#/splits/Pull%20A');
    expect(result.current.options.length).toBeGreaterThan(1);
  });

  it('is an edit for 0-0', async () => {
    const { result } = setup('Pull A', '0-0');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.adding).toBe(false);
  });

  it('says missing for an unknown session, a slot that is not there or an address that is not one', async () => {
    for (const [session, slot] of [
      ['Legs', '0-0'],
      ['Pull A', '0-9'],
      ['Pull A', 'oops'],
    ] as const) {
      const { result } = setup(session, slot);
      await waitFor(() => expect(result.current.status).toBe('missing'));
    }
  });

  it('says so when the file cannot be read', async () => {
    store.readProgramMd = () => Promise.reject(new Error('disk gone'));
    const { result } = setup('Pull A', '0-0');
    await waitFor(() => expect(result.current.status).toBe('failed'));
    expect(result.current.loadError).toContain('disk gone');
  });

  it('saves an edit in place and keeps the file when a write fails', async () => {
    const { result } = setup('Pull A', '0-0');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    store.updateProgram = () => Promise.reject(new Error('read-only'));
    await act(async () => result.current.submit());
    await waitFor(() => expect(result.current.failure).toBe('Not saved: read-only'));
    expect((await slots()).map(s => s.exercise)).toEqual(['Cable Curl']);
  });
});
