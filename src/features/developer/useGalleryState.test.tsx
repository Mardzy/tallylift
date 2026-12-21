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
});
