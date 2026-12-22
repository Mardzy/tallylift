import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDatePickerState } from './useDatePickerState';

const input = (showPicker: () => void) => Object.assign(document.createElement('input'), { showPicker });

describe('useDatePickerState', () => {
  it('shows the device picker', () => {
    const showPicker = vi.fn();
    const { result } = renderHook(() => useDatePickerState());
    result.current.picker.current = input(showPicker);
    act(() => result.current.open());
    expect(showPicker).toHaveBeenCalledOnce();
  });

  it('focuses the input where the picker cannot open', () => {
    const { result } = renderHook(() => useDatePickerState());
    const el = input(() => {
      throw new Error('not allowed');
    });
    document.body.append(el);
    result.current.picker.current = el;
    act(() => result.current.open());
    expect(document.activeElement).toBe(el);
    el.remove();
  });
});
