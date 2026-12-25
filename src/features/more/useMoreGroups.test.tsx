import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FLAG_NAMES, setFlag } from '../../shared/flags';
import { useMoreGroups } from './useMoreGroups';

const appItems = () =>
  renderHook(() => useMoreGroups())
    .result.current.find(g => g.id === 'app')
    ?.items.map(i => i.id);

beforeEach(() => {
  for (const name of FLAG_NAMES) {
    setFlag(name, null);
  }
});
afterEach(cleanup);

describe('useMoreGroups', () => {
  it('shows GitHub sync with or without a sync, and hides the flag example by default', () => {
    expect(appItems()).toEqual(['settings', 'githubSync', 'aiCoach', 'about']);
  });

  it('shows the flag example when its flag goes on', () => {
    const { result } = renderHook(() => useMoreGroups());
    act(() => setFlag('flagExample', true));
    expect(result.current.find(g => g.id === 'app')?.items.map(i => i.id)).toContain('flagExample');
  });
});
