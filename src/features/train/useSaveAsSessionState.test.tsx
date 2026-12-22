import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { parseProgram } from '../../../lib/program';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useSaveAsSessionState } from './useSaveAsSessionState';
import { useSplitInfoState } from './useSplitInfoState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});

function setup(sessionName: string) {
  const onClose = vi.fn();
  const onDone = vi.fn();
  const r = renderHook(() =>
    useSaveAsSessionState({
      store,
      info: useSplitInfoState(store, 0),
      date: '2026-12-11',
      sessionName,
      onClose,
      onDone,
    }),
  );
  return { ...r, onClose, onDone };
}
const ready = () => new Promise(r => setTimeout(r, 20));

describe('useSaveAsSessionState', () => {
  it('refuses a name already in the split', async () => {
    const { result, onDone } = setup('Pull A');
    await ready();
    await act(async () => result.current.save());
    await waitFor(() => expect(result.current.error).toMatch(/already exists/));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('saves a spare session outside the rotation', async () => {
    const { result, onClose, onDone } = setup('Arms');
    await ready();
    await act(async () => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
    const program = parseProgram((await store.readProgramMd('sam'))!);
    expect(program.sessions.map(s => s.name)).toContain('Arms');
    expect(program.rotation).not.toContain('Arms');
    expect(showToast).toHaveBeenCalledWith('Saved Arms as a spare session');
  });

  it('adds it to the end of the rotation when asked', async () => {
    const { result, onDone } = setup('Arms');
    await ready();
    act(() => result.current.onWhereChange(null, { value: 'rotation' }));
    await act(async () => result.current.save());
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const program = parseProgram((await store.readProgramMd('sam'))!);
    expect(program.rotation.at(-1)).toBe('Arms');
    expect(showToast).toHaveBeenCalledWith('Saved Arms in the rotation');
  });
});
