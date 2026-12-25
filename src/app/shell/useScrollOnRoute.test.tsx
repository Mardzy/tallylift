import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrollOnRoute } from './useScrollOnRoute';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useScrollOnRoute', () => {
  it('opens a screen reached by a link at its top, and a list reached by Back where it was left', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    const { rerender } = renderHook(({ route, back }) => useScrollOnRoute(route, back), {
      initialProps: { route: 'exercises', back: '#/more' as string | null },
    });
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 4942, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    rerender({ route: 'exercises/bench', back: '#/exercises' });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    rerender({ route: 'exercises', back: '#/more' });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 4942);
  });
});
