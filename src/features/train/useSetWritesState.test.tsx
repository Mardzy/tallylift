import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { useSetWritesState } from './useSetWritesState';

const row: SessionRow = {
  id: 'bench',
  name: 'Bench',
  kit: '',
  side: '',
  previous: [],
  previousDate: '',
  goals: [
    { load: '50', reps: '8' },
    { load: '50', reps: '8' },
  ],
  did: ['50 × 8'],
};

function setup(store: Partial<WritableStore>, over: { editing?: number | null; setIndex?: number } = {}) {
  const select = vi.fn();
  const refetch = vi.fn();
  const endEdit = vi.fn();
  const full = { defaultAthlete: async () => 'sam', ...store } as WritableStore;
  const hook = renderHook(() =>
    useSetWritesState({
      store: full,
      date: '2026-12-01',
      row,
      setIndex: over.setIndex ?? 1,
      editing: over.editing ?? null,
      shown: {},
      refetch,
      select,
      endEdit,
      rows: [],
      isRowDone: () => false,
      open: vi.fn(),
    }),
  );
  return { ...hook, refetch, endEdit, select };
}

describe('useSetWritesState', () => {
  it('appends the next set, and finishing the last goal leaves no rest running', async () => {
    const appendSet = vi.fn().mockResolvedValue('');
    const { result, endEdit } = setup({ appendSet });
    await act(async () => void (await result.current.save('52.5', '8')));
    expect(appendSet).toHaveBeenCalledWith('sam', '2026-12-01', 'bench', '52.5', '8');
    expect(result.current.lastLogged).toMatchObject({ index: 1, load: '52.5', reps: '8' });
    expect(result.current.rest.seconds).toBeNull();
    expect(endEdit).toHaveBeenCalled();
  });

  it('starts the rest timer when goals remain', async () => {
    const { result } = setup({ appendSet: vi.fn().mockResolvedValue('') }, { setIndex: 0 });
    await act(async () => void (await result.current.save('50', '8')));
    expect(result.current.rest.seconds).toBe(0);
  });

  it('updates an edited set against the set as shown', async () => {
    const updateSet = vi.fn().mockResolvedValue('');
    const { result } = setup({ updateSet }, { editing: 0, setIndex: 0 });
    await act(async () => void (await result.current.save('55', '9')));
    expect(updateSet).toHaveBeenCalledWith(
      'sam',
      '2026-12-01',
      'bench',
      0,
      { load: '55', reps: '9' },
      { load: '50', reps: '8' },
    );
    expect(result.current.lastLogged).toBeNull();
  });

  it('undoes even while the buttons are held', async () => {
    const updateSet = vi.fn().mockResolvedValue('');
    const { result } = setup({ appendSet: vi.fn().mockResolvedValue(''), updateSet });
    await act(async () => void (await result.current.save('52.5', '8')));
    expect(result.current.hold).toBe(true);
    await act(async () => void (await result.current.undo()));
    expect(updateSet).toHaveBeenCalledWith('sam', '2026-12-01', 'bench', 1, null, { load: '52.5', reps: '8' });
    expect(result.current.lastLogged).toBeNull();
  });

  it('an undo taken before the set was logged still undoes it', async () => {
    const updateSet = vi.fn().mockResolvedValue('');
    const { result } = setup({ appendSet: vi.fn().mockResolvedValue(''), updateSet });
    const early = result.current.undo;
    await act(async () => void (await result.current.save('52.5', '8')));
    await act(async () => void (await early()));
    expect(updateSet).toHaveBeenCalledWith('sam', '2026-12-01', 'bench', 1, null, { load: '52.5', reps: '8' });
  });

  it('undo goes back to the exercise it undoes', async () => {
    const { result, select } = setup({
      appendSet: vi.fn().mockResolvedValue(''),
      updateSet: vi.fn().mockResolvedValue(''),
    });
    await act(async () => void (await result.current.save('52.5', '8')));
    select.mockClear();
    await act(async () => void (await result.current.undo()));
    expect(select).toHaveBeenCalledWith('bench');
  });

  it('reports a failed save and refetches a stale day', async () => {
    const appendSet = vi.fn().mockRejectedValue(new StaleLogError('p', 'Bench'));
    const { result, refetch } = setup({ appendSet });
    await act(async () => void (await result.current.save('52.5', '8')));
    expect(result.current.saveError).toContain('Bench');
    expect(refetch).toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
  });
});
