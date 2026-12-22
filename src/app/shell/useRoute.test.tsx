import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useRoute } from './useRoute';

beforeEach(() => {
  location.hash = '';
});
afterEach(cleanup);

/** Move to a hash the way a link does, and let the hashchange arrive. */
async function go(hash: string) {
  await act(async () => {
    location.hash = hash;
    await new Promise(done => setTimeout(done, 0));
  });
}

describe('useRoute', () => {
  it('opens the route in the address bar', () => {
    location.hash = '#/history';
    const { result } = renderHook(() => useRoute());
    expect(result.current.route).toBe('history');
    expect(result.current.entry.tab).toBe('history');
  });

  it('follows the address bar', async () => {
    const { result } = renderHook(() => useRoute());
    await go('#/splits');
    expect(result.current.route).toBe('splits');
    expect(result.current.entry.tab).toBe('more');
  });

  it('keeps the entry state when it replaces an unknown link', () => {
    history.replaceState({ keep: 1 }, '', '#/nowhere');
    renderHook(() => useRoute());
    expect(location.hash).toBe('#/today');
    expect(history.state).toEqual({ keep: 1 });
  });

  it('replaces an unknown link with Train in the address bar', () => {
    location.hash = '#/nowhere';
    const { result } = renderHook(() => useRoute());
    expect(result.current.route).toBe('today');
    expect(location.hash).toBe('#/today');
  });

  it('moves the old Settings link to its new home', () => {
    location.hash = '#/profile/settings';
    const { result } = renderHook(() => useRoute());
    expect(result.current.route).toBe('more/settings');
    expect(location.hash).toBe('#/more/settings');
  });
});
