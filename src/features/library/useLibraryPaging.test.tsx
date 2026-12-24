import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PAGE, useLibraryPaging } from './useLibraryPaging';

const items = Array.from({ length: PAGE * 2 + 5 }, (_, i) => i);

describe('useLibraryPaging', () => {
  it('draws a page, adds one on showMore and starts over on reset', () => {
    const { result } = renderHook(() => useLibraryPaging(items));
    expect(result.current.visible).toHaveLength(PAGE);
    act(() => result.current.showMore());
    expect(result.current.visible).toHaveLength(PAGE * 2);
    act(() => result.current.reset());
    expect(result.current.visible).toHaveLength(PAGE);
  });
});
