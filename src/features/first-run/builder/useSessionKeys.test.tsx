import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSessionKeys } from './useSessionKeys';

describe('useSessionKeys', () => {
  it('gives each session its own key', () => {
    const { result } = renderHook(() => useSessionKeys(3));
    expect(new Set(result.current.ids).size).toBe(3);
  });

  it('keeps the keys of the others when one is added, copied or removed', () => {
    const { result, rerender } = renderHook(({ n }) => useSessionKeys(n), { initialProps: { n: 3 } });
    const [a, b, c] = result.current.ids as [number, number, number];
    act(() => {
      result.current.insertAfter(0);
      rerender({ n: 4 });
    });
    expect(result.current.ids).toHaveLength(4);
    expect(result.current.ids[0]).toBe(a);
    expect(result.current.ids.slice(2)).toEqual([b, c]);
    act(() => {
      result.current.removeAt(1);
      rerender({ n: 3 });
    });
    expect(result.current.ids).toEqual([a, b, c]);
    act(() => {
      result.current.append();
      rerender({ n: 4 });
    });
    expect(result.current.ids.slice(0, 3)).toEqual([a, b, c]);
    expect(new Set(result.current.ids).size).toBe(4);
  });

  it('starts again with new keys when the plan is rebuilt with another number of sessions', () => {
    const { result, rerender } = renderHook(({ n }) => useSessionKeys(n), { initialProps: { n: 2 } });
    const before = result.current.ids;
    rerender({ n: 3 });
    expect(result.current.ids).toHaveLength(3);
    expect(result.current.ids.some(id => before.includes(id))).toBe(false);
  });
});
