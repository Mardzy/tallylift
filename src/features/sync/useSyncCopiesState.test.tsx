import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeSyncFs, queryWrapper, syncState } from './syncTestKit';
import { useSyncCopiesState } from './useSyncCopiesState';

afterEach(cleanup);

const copy = { file: 'f1', path: 'exercises.md', at: '2026-12-02T09:00:00.000Z' };

describe('useSyncCopiesState', () => {
  it('has no copies without a running sync, and does not ask for any', () => {
    const { result } = renderHook(() => useSyncCopiesState(undefined, null), { wrapper: queryWrapper });
    expect(result.current.copies).toEqual([]);
  });

  it('reads the set-aside copies, and again after refresh', async () => {
    const fs = fakeSyncFs();
    fs.copies.mockResolvedValue([copy]);
    const { result } = renderHook(() => useSyncCopiesState(fs, syncState()), { wrapper: queryWrapper });
    await waitFor(() => expect(result.current.copies).toEqual([copy]));
    fs.copies.mockResolvedValue([]);
    await act(async () => result.current.refresh());
    await waitFor(() => expect(result.current.copies).toEqual([]));
    expect(fs.copies).toHaveBeenCalledTimes(2);
  });
});
