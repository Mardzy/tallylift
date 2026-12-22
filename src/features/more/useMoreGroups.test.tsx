import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FLAG_NAMES, setFlag } from '../../shared/flags';
import { setSyncState, type SyncState } from '../../shared/sync';
import { useMoreGroups } from './useMoreGroups';

const appItems = () =>
  renderHook(() => useMoreGroups())
    .result.current.find(g => g.id === 'app')
    ?.items.map(i => i.id);
const syncing: SyncState = {
  head: null,
  manifest: {},
  pending: {},
  conflicts: {},
  reasons: {},
  allowed: {},
  lastSync: null,
  lastError: null,
};

beforeEach(() => {
  setSyncState(null);
  for (const name of FLAG_NAMES) {
    setFlag(name, null);
  }
});
afterEach(cleanup);

describe('useMoreGroups', () => {
  it('hides GitHub sync and the flag example by default', () => {
    expect(appItems()).toEqual(['settings', 'aiCoach', 'about']);
  });

  it('shows the flag example when its flag goes on', () => {
    const { result } = renderHook(() => useMoreGroups());
    act(() => setFlag('flagExample', true));
    expect(result.current.find(g => g.id === 'app')?.items.map(i => i.id)).toContain('flagExample');
  });

  it('shows GitHub sync while a sync is running', () => {
    const { result } = renderHook(() => useMoreGroups());
    act(() => setSyncState(syncing));
    expect(result.current.find(g => g.id === 'app')?.items.map(i => i.id)).toContain('githubSync');
  });
});
