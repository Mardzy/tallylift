import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSaveHold } from './useSaveHold';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useSaveHold', () => {
  it('is off until a save', () => {
    const { result } = renderHook(() => useSaveHold({}));
    expect(result.current.hold).toBe(false);
  });

  it('holds until the day is read again', () => {
    const before = {};
    const { result, rerender } = renderHook(({ shown }) => useSaveHold(shown), { initialProps: { shown: before } });
    act(() => result.current.holdUntilRead());
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.hold).toBe(true);
    rerender({ shown: {} });
    act(() => void vi.advanceTimersByTime(500));
    expect(result.current.hold).toBe(false);
  });

  it('lets go after 3 seconds if the day never changes', () => {
    const { result } = renderHook(() => useSaveHold(undefined));
    act(() => result.current.holdUntilRead());
    expect(result.current.hold).toBe(true);
    act(() => void vi.advanceTimersByTime(3100));
    expect(result.current.hold).toBe(false);
  });
});
