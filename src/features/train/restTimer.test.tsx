import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatRest, useRestTimer } from './restTimer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('formatRest', () => {
  it('shows minutes and padded seconds', () => {
    expect(formatRest(0)).toBe('0:00');
    expect(formatRest(84)).toBe('1:24');
    expect(formatRest(605)).toBe('10:05');
  });
});

describe('useRestTimer', () => {
  it('is off until a set is logged', () => {
    const { result } = renderHook(() => useRestTimer());
    expect(result.current.seconds).toBeNull();
  });

  it('starts at 0:00 and reads 1:24 after 84 seconds', () => {
    const { result } = renderHook(() => useRestTimer());
    act(() => result.current.start());
    expect(formatRest(result.current.seconds ?? -1)).toBe('0:00');
    act(() => void vi.advanceTimersByTime(84_000));
    expect(formatRest(result.current.seconds ?? -1)).toBe('1:24');
  });

  it('starts over on the next start', () => {
    const { result } = renderHook(() => useRestTimer());
    act(() => result.current.start());
    act(() => void vi.advanceTimersByTime(30_000));
    act(() => result.current.start());
    expect(result.current.seconds).toBe(0);
  });

  it('stops, and stays stopped', () => {
    const { result } = renderHook(() => useRestTimer());
    act(() => result.current.start());
    act(() => result.current.stop());
    act(() => void vi.advanceTimersByTime(5_000));
    expect(result.current.seconds).toBeNull();
  });

  it('stops when the reset key changes', () => {
    const { result, rerender } = renderHook(({ day }) => useRestTimer(day), { initialProps: { day: 'a' } });
    act(() => result.current.start());
    rerender({ day: 'b' });
    expect(result.current.seconds).toBeNull();
  });
});
