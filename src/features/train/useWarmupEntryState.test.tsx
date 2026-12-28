import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionRow } from '../../../lib/types';
import { TrainProvider } from './TrainContext';
import type { TrainScreenState } from './useTrainScreenState';
import { useWarmupEntryState } from './useWarmupEntryState';

const showToast = vi.hoisted(() => vi.fn());
vi.mock('../../toast', () => ({ showToast }));

const row = { id: 'bench', goals: [], warmups: ['20 × 5', '40 × 3'] } as unknown as SessionRow;

function setup(at: number | 'new', warmups = row.warmups) {
  const saveWarmup = vi.fn().mockResolvedValue(true);
  const removeWarmup = vi.fn().mockResolvedValue(true);
  const train = { row: { ...row, warmups }, busy: false, hold: false, saveWarmup, removeWarmup, cancelEdit: vi.fn() };
  const state = { units: 'metric', train } as unknown as TrainScreenState;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <TrainProvider value={state}>{children}</TrainProvider>
  );
  return { ...renderHook(() => useWarmupEntryState(at), { wrapper }), saveWarmup, removeWarmup };
}

beforeEach(() => showToast.mockClear());

describe('useWarmupEntryState', () => {
  it('starts empty without an earlier warm-up, and is not called wrong before anything is typed', () => {
    const { result } = setup('new', []);
    expect([result.current.load, result.current.reps]).toEqual(['', '']);
    expect(result.current.valid).toBe(false);
    expect(result.current.wrong).toBe(false);
  });

  it('starts a new warm-up from the one before it and saves it', async () => {
    const { result, saveWarmup } = setup('new');
    expect([result.current.load, result.current.reps]).toEqual(['40', '3']);
    await act(async () => result.current.onSubmit());
    expect(saveWarmup).toHaveBeenCalledWith('new', '40', '3');
    expect(showToast).toHaveBeenCalledWith('Saved warm-up: 40 × 3');
  });

  it('edits and deletes a logged warm-up', async () => {
    const { result, removeWarmup } = setup(0);
    expect([result.current.load, result.current.reps]).toEqual(['20', '5']);
    await act(async () => result.current.onDelete());
    expect(removeWarmup).toHaveBeenCalledWith(0);
    expect(showToast).toHaveBeenCalledWith('Deleted warm-up');
  });
});
