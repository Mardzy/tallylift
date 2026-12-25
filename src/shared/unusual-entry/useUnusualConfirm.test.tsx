import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useUnusualConfirm } from './useUnusualConfirm';

const entry = (storedLoad: string, reps: string) => ({ storedLoad, reps, set: `${storedLoad} × ${reps}` });

describe('useUnusualConfirm', () => {
  it('saves an ordinary set straight away without asking', () => {
    const { result } = renderHook(() => useUnusualConfirm());
    const save = vi.fn();
    act(() => result.current.guard(entry('100', '5'), save));
    expect(save).toHaveBeenCalledOnce();
    expect(result.current.asking).toBe(false);
  });

  it('asks about a very high set and saves only after the person confirms', () => {
    const { result } = renderHook(() => useUnusualConfirm());
    const save = vi.fn();
    act(() => result.current.guard(entry('1500', '5'), save));
    expect(save).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ asking: true, kind: 'load', set: '1500 × 5' });
    act(() => result.current.confirm());
    expect(save).toHaveBeenCalledOnce();
    expect(result.current.asking).toBe(false);
  });

  it('cancel saves nothing and closes the question', () => {
    const { result } = renderHook(() => useUnusualConfirm());
    const save = vi.fn();
    act(() => result.current.guard(entry('60', '1000'), save));
    expect(result.current.kind).toBe('reps');
    act(() => result.current.cancel());
    expect(save).not.toHaveBeenCalled();
    expect(result.current.asking).toBe(false);
  });
});
