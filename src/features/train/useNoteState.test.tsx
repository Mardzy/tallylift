import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { SessionRow } from '../../../lib/types';
import { TrainProvider, type TrainCoreState } from './TrainContext';
import { useNoteState } from './useNoteState';

const row: SessionRow = {
  id: 'curl',
  name: 'Curl',
  kit: '',
  side: '',
  previous: [],
  previousDate: '',
  goals: [],
  did: ['20 × 10'],
  notes: { exercise: '', sets: { 0: 'old' } },
};

function setup(ok: boolean) {
  const saveNote = vi.fn().mockResolvedValue(ok);
  const value = { train: { saveNote } } as unknown as TrainCoreState;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <TrainProvider value={value}>{children}</TrainProvider>
  );
  return { ...renderHook(() => useNoteState(row, 0), { wrapper }), saveNote };
}

describe('useNoteState', () => {
  it('opens on the saved note, saves against it and closes', async () => {
    const { result, saveNote } = setup(true);
    act(() => result.current.start());
    expect(result.current.text).toBe('old');
    act(() => result.current.setText('new'));
    await act(async () => result.current.save());
    expect(saveNote).toHaveBeenCalledWith('curl', 0, 'new', 'old');
    expect(result.current.open).toBe(false);
  });

  it('stays open and says so when the save fails', async () => {
    const { result } = setup(false);
    act(() => result.current.start());
    await act(async () => result.current.save());
    expect(result.current).toMatchObject({ open: true, failed: true });
  });
});
