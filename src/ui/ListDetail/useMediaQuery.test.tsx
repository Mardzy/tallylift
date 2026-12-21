import { act, renderHook, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from './stubMatchMedia';
import { useMediaQuery } from './useMediaQuery';

afterEach(cleanup);

afterEach(() => vi.unstubAllGlobals());

describe('useMediaQuery', () => {
  it('reports whether the query matches', () => {
    stubMatchMedia(360);
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));
    expect(result.current).toBe(false);
  });

  it('follows the window as it changes', () => {
    const screen = stubMatchMedia(360);
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'));
    act(() => screen.setWidth(1280));
    expect(result.current).toBe(true);
    act(() => screen.setWidth(500));
    expect(result.current).toBe(false);
  });
});
