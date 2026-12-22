import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setSyncState, type SyncState } from '../../shared/sync';
import { useMoreCounts } from './useMoreCounts';

const state = (conflicts: SyncState['conflicts']): SyncState => ({
  head: null,
  manifest: {},
  pending: {},
  conflicts,
  reasons: {},
  allowed: {},
  lastSync: null,
  lastError: null,
});

beforeEach(() => setSyncState(null));
afterEach(cleanup);

describe('useMoreCounts', () => {
  it('has no count while sync is off or nothing needs a choice', () => {
    const { result } = renderHook(() => useMoreCounts());
    expect(result.current).toEqual({});
    act(() => setSyncState(state({})));
    expect(result.current).toEqual({});
  });

  it('counts the files that need a choice, and drops the count once they are settled', () => {
    const { result } = renderHook(() => useMoreCounts());
    act(() => setSyncState(state({ 'athletes/me/log/2026-12-01.md': 'abc' })));
    expect(result.current).toEqual({ githubSync: 1 });
    act(() => setSyncState(state({})));
    expect(result.current).toEqual({});
  });
});
