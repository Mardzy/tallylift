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

describe('useLibraryPaging keep', () => {
  it('draws the page that holds the kept item and shrinks back when it is gone', () => {
    const at = PAGE + 20;
    const { result, rerender } = renderHook(({ k }) => useLibraryPaging(items, x => x === k), {
      initialProps: { k: at },
    });
    expect(result.current.visible).toHaveLength(PAGE * 2);
    expect(result.current.visible).toContain(at);
    rerender({ k: -1 });
    expect(result.current.visible).toHaveLength(PAGE);
  });
});
