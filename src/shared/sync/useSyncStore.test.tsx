// The sync status is memory only: it never touches localStorage (the queue itself is saved by syncedFs).
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncState } from './useSyncStore';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

const state = { pending: {} } as unknown as SyncState;

describe('sync status store', () => {
  it('starts empty, shows the status it is given and clears it', async () => {
    const { setSyncState, useSyncStore } = await import('./useSyncStore');
    const { result } = renderHook(() => useSyncStore(s => s.state));
    expect(result.current).toBeNull();
    act(() => setSyncState(state));
    expect(result.current).toBe(state);
    act(() => setSyncState(null));
    expect(result.current).toBeNull();
  });

  it('writes nothing to localStorage', async () => {
    const { setSyncState } = await import('./useSyncStore');
    act(() => setSyncState(state));
    expect(localStorage.length).toBe(0);
  });

  it('is the store the GitHub sync updates', async () => {
    const { disconnect } = await import('../../data/github-sync');
    const { setSyncState, useSyncStore } = await import('./useSyncStore');
    act(() => setSyncState(state));
    await act(async () => disconnect());
    expect(useSyncStore.getState().state).toBeNull();
  });
});
