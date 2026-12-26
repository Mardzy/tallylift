import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToday } from './useToday';
import { DAY_CHECK_MS } from './watchDay';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] }));
afterEach(() => vi.useRealTimers());

describe('useToday', () => {
  it('moves to the next day when the clock passes midnight', () => {
    vi.setSystemTime(new Date(2026, 11, 11, 23, 59, 0));
    const { result } = renderHook(() => useToday());
    expect(result.current).toBe('2026-12-11');
    act(() => {
      vi.advanceTimersByTime(DAY_CHECK_MS * 3);
    });
    expect(result.current).toBe('2026-12-12');
  });
});
