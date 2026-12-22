import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRemoveAsk } from './useRemoveAsk';

describe('useRemoveAsk', () => {
  it('asks, and removes only on confirm', () => {
    const remove = vi.fn();
    const { result } = renderHook(() => useRemoveAsk(['A', 'B'], remove));
    act(() => result.current.ask(1));
    expect(result.current.removing).toBe(1);
    expect(result.current.removingName).toBe('B');
    act(() => result.current.cancel());
    expect(remove).not.toHaveBeenCalled();
    act(() => result.current.ask(1));
    act(() => result.current.confirm());
    expect(remove).toHaveBeenCalledWith(1);
    expect(result.current.removing).toBeNull();
    expect(result.current.addFocus).toBe(1);
  });

  it('removes nothing if the list changed under the open question', () => {
    const remove = vi.fn();
    const { result, rerender } = renderHook(({ names }) => useRemoveAsk(names, remove), {
      initialProps: { names: ['A', 'B'] },
    });
    act(() => result.current.ask(1));
    rerender({ names: ['B'] });
    act(() => result.current.confirm());
    expect(remove).not.toHaveBeenCalled();
    expect(result.current.addFocus).toBe(0);
    expect(result.current.removing).toBeNull();
  });
});
