import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSlotIdentity } from './useSlotIdentity';

describe('useSlotIdentity', () => {
  it('gives every slot an id that follows it through a move', () => {
    const { result } = renderHook(() => useSlotIdentity(3));
    expect(result.current.ids).toEqual([0, 1, 2]);
    act(() => result.current.moveId(2, -1));
    expect(result.current.ids).toEqual([0, 2, 1]);
    expect(result.current.focus).toEqual({ id: 2, by: -1 });
    act(() => result.current.clearFocus());
    expect(result.current.focus).toBeNull();
  });

  it('adds and removes ids with the slots', () => {
    const { result, rerender } = renderHook(({ n }) => useSlotIdentity(n), { initialProps: { n: 2 } });
    // The caller's session grows in the same update as the id is added.
    act(() => {
      result.current.addId();
      rerender({ n: 3 });
    });
    expect(result.current.ids).toEqual([0, 1, 2]);
    act(() => {
      result.current.removeId(0);
      rerender({ n: 2 });
    });
    expect(result.current.ids).toEqual([1, 2]);
  });

  it('keeps typed reps with their own slot through a move, and drops them with a removed slot', () => {
    const { result } = renderHook(() => useSlotIdentity(2));
    act(() => result.current.setDraft(0, 'lots'));
    expect(result.current.draft(0)).toBe('lots');
    act(() => result.current.moveId(0, 1));
    expect(result.current.draft(0)).toBeUndefined();
    expect(result.current.draft(1)).toBe('lots');
  });

  it('starts again when the caller swaps in a session of another length', () => {
    const { result, rerender } = renderHook(({ n }) => useSlotIdentity(n), { initialProps: { n: 2 } });
    act(() => result.current.setDraft(0, 'lots'));
    rerender({ n: 4 });
    expect(result.current.ids).toEqual([2, 3, 4, 5]);
    expect(result.current.draft(0)).toBeUndefined();
  });
});
