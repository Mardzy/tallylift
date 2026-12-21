import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useGalleryState } from './useGalleryState';

describe('useGalleryState', () => {
  it('starts on the list and can show the detail', () => {
    const { result } = renderHook(() => useGalleryState());
    expect(result.current.showDetail).toBe(false);
    act(() => result.current.setShowDetail(true));
    expect(result.current.showDetail).toBe(true);
  });

  it('opens and closes the sheet and one confirm dialog at a time', () => {
    const { result } = renderHook(() => useGalleryState());
    act(() => result.current.openSheet());
    expect(result.current.sheetOpen).toBe(true);
    act(() => result.current.closeSheet());
    expect(result.current.sheetOpen).toBe(false);
    act(() => result.current.openPlain());
    expect(result.current.confirm).toBe('plain');
    act(() => result.current.openDanger());
    expect(result.current.confirm).toBe('danger');
    act(() => result.current.closeConfirm());
    expect(result.current.confirm).toBe('none');
  });

  it('holds the sample theme and weight', () => {
    const { result } = renderHook(() => useGalleryState());
    act(() => result.current.setTheme('dark'));
    act(() => result.current.setWeight(62.5));
    expect(result.current.theme).toBe('dark');
    expect(result.current.weight).toBe(62.5);
  });
});
