import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import { useNoteWriteState } from './useNoteWriteState';

function setup(setNote: WritableStore['setNote']) {
  const refetch = vi.fn();
  const setSaveError = vi.fn();
  const store = { defaultAthlete: async () => 'sam', setNote } as unknown as WritableStore;
  const { result } = renderHook(() => useNoteWriteState({ store, date: '2026-12-01', refetch, setSaveError }));
  return { save: result.current, refetch, setSaveError };
}

describe('useNoteWriteState', () => {
  it('writes the note on the day', async () => {
    const setNote = vi.fn().mockResolvedValue('');
    const { save } = setup(setNote);
    await expect(save('curl', 1, 'L8 R10', '')).resolves.toBe(true);
    expect(setNote).toHaveBeenCalledWith('sam', '2026-12-01', 'curl', 1, 'L8 R10', '');
  });

  it('reads the day again when it changed elsewhere', async () => {
    const { save, refetch, setSaveError } = setup(vi.fn().mockRejectedValue(new StaleLogError('p', 'curl')));
    await expect(save('curl', null, 'x', '')).resolves.toBe(false);
    expect(refetch).toHaveBeenCalled();
    expect(setSaveError).toHaveBeenLastCalledWith(expect.stringContaining('curl'));
  });
});
