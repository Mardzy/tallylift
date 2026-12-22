import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChatItem } from './items';
import { useTranscriptScroll } from './useTranscriptScroll';

const user: ChatItem = { key: 'u1', kind: 'user', text: 'Bench 60 for 8' };
const answer = (text: string): ChatItem => ({ key: 'a1', kind: 'answer', text });

/** The hook with a scroll box of 1000 px in a 400 px window, scrolled to `top`. */
function setup(top: number, working = false) {
  const view = renderHook(({ items, busy }) => useTranscriptScroll(items, busy), {
    initialProps: { items: [user], busy: working },
  });
  const box = document.createElement('div');
  Object.defineProperty(box, 'scrollHeight', { configurable: true, value: 1000 });
  Object.defineProperty(box, 'clientHeight', { configurable: true, value: 400 });
  box.scrollTop = top;
  view.result.current.ref.current = box;
  act(() => view.result.current.onScroll());
  return { view, box };
}

describe('useTranscriptScroll', () => {
  it('scrolls new items into view', () => {
    const { view, box } = setup(600);
    view.rerender({ items: [user, answer('More')], busy: false });
    expect(box.scrollTop).toBe(1000);
  });

  it('follows text streaming into the last answer', () => {
    const { view, box } = setup(600);
    view.rerender({ items: [user, answer('More')], busy: false });
    box.scrollTop = 600;
    view.rerender({ items: [user, answer('More text')], busy: false });
    expect(box.scrollTop).toBe(1000);
  });

  it('leaves the scroll alone while the person has scrolled up', () => {
    const { view, box } = setup(100);
    view.rerender({ items: [user, answer('More')], busy: false });
    expect(box.scrollTop).toBe(100);
  });

  it('follows again once the person is back at the bottom', () => {
    const { view, box } = setup(100);
    box.scrollTop = 600;
    act(() => view.result.current.onScroll());
    view.rerender({ items: [user, answer('More')], busy: false });
    expect(box.scrollTop).toBe(1000);
  });

  it('jumps to the bottom when the person sends a message while scrolled up', () => {
    const { view, box } = setup(100);
    view.rerender({ items: [user, answer('More'), { key: 'u2', kind: 'user', text: 'And incline' }], busy: false });
    expect(box.scrollTop).toBe(1000);
  });

  it('follows the working line appearing and going away', () => {
    const { view, box } = setup(600, true);
    view.rerender({ items: [user], busy: false });
    expect(box.scrollTop).toBe(1000);
  });
});
