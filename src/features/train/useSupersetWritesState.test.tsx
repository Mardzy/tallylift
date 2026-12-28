import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { useSupersetWritesState } from './useSupersetWritesState';

const row = { id: 'bench' } as SessionRow;
const run = vi.fn(async (job: (athlete: string) => Promise<unknown>) => (await job('sam'), true));

describe('useSupersetWritesState', () => {
  it("changes the open exercise's superset on the day", async () => {
    const editPlanSuperset = vi.fn().mockResolvedValue(undefined);
    const store = { editPlanSuperset } as unknown as WritableStore;
    const { result } = renderHook(() =>
      useSupersetWritesState({ store, date: '2026-12-01', row, run, rows: [], isRowDone: () => false, open: vi.fn() }),
    );
    await result.current.setSuperset('link');
    expect(editPlanSuperset).toHaveBeenCalledWith('sam', '2026-12-01', 'bench', 'link');
  });

  it('writes nothing with no day or no open exercise', async () => {
    const { result } = renderHook(() =>
      useSupersetWritesState({
        store: {} as WritableStore,
        date: null,
        row,
        run,
        rows: [],
        isRowDone: () => false,
        open: vi.fn(),
      }),
    );
    expect(await result.current.setSuperset('unlink')).toBe(false);
  });
});
