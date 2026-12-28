import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { useWarmupWritesState } from './useWarmupWritesState';

const row = { id: 'bench', warmups: ['20 × 5'] } as unknown as SessionRow;

function setup() {
  const store = { appendWarmup: vi.fn(), updateWarmup: vi.fn() };
  const endEdit = vi.fn();
  const run = async (job: (athlete: string) => Promise<unknown>, after: () => void) => {
    await job('sam');
    after();
    return true;
  };
  const { result } = renderHook(() =>
    useWarmupWritesState({ store: store as unknown as WritableStore, date: '2026-12-01', row, endEdit, run }),
  );
  return { result, store, endEdit };
}

describe('useWarmupWritesState', () => {
  it('appends a new warm-up and closes the entry', async () => {
    const { result, store, endEdit } = setup();
    await result.current.saveWarmup('new', '30', '3');
    expect(store.appendWarmup).toHaveBeenCalledWith('sam', '2026-12-01', 'bench', '30', '3');
    expect(endEdit).toHaveBeenCalled();
  });

  it('updates and deletes against the warm-up as shown', async () => {
    const { result, store } = setup();
    await result.current.saveWarmup(0, '22.5', '5');
    expect(store.updateWarmup).toHaveBeenLastCalledWith(
      'sam',
      '2026-12-01',
      'bench',
      0,
      { load: '22.5', reps: '5' },
      { load: '20', reps: '5' },
    );
    await result.current.removeWarmup(0);
    expect(store.updateWarmup).toHaveBeenLastCalledWith('sam', '2026-12-01', 'bench', 0, null, {
      load: '20',
      reps: '5',
    });
  });
});
