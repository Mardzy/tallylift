import { act, render } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRevealCurrent } from './useRevealCurrent';

const scrollIntoView = vi.fn();
const calls: string[] = [];

/** The shell's reset (app/shell/scrollMemory): scroll to the top now and, while the page is not there, each frame. */
function scrollWhenReachable(y: number) {
  window.scrollTo(0, y);
  let frames = 0;
  let id = 0;
  const step = () => {
    if (Math.abs(window.scrollY - y) < 1 || ++frames > 30) return;
    window.scrollTo(0, y);
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

/** The list, with the shell's reset to the top running in an effect after the list's own, as in the app. */
function Screen({ id, rows }: { id: string | null; rows: number }) {
  const ref = useRevealCurrent<HTMLDivElement>(id, rows);
  return (
    <div ref={ref}>
      <a href="#a">A</a>
      <a href="#b" aria-current="page">
        B
      </a>
    </div>
  );
}
function Shell({ id, rows }: { id: string | null; rows: number }) {
  React.useEffect(() => scrollWhenReachable(0), [id]);
  return <Screen id={id} rows={rows} />;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  scrollIntoView.mockImplementation(() => calls.push('reveal'));
  vi.spyOn(window, 'scrollTo').mockImplementation(() => void calls.push('top'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  scrollIntoView.mockReset();
  calls.length = 0;
});

describe('useRevealCurrent', () => {
  it('scrolls the current row into view once the shell has sent the screen to its top', () => {
    render(<Shell id="b" rows={2} />);
    act(() => void vi.advanceTimersByTime(100));
    expect(calls[0]).toBe('top');
    expect(calls.at(-1)).toBe('reveal');
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });
  it('does not pull the view back when more rows are drawn', () => {
    const { rerender } = render(<Screen id="b" rows={2} />);
    act(() => void vi.advanceTimersByTime(100));
    rerender(<Screen id="b" rows={4} />);
    act(() => void vi.advanceTimersByTime(100));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });
  it('leaves the list alone when none is open', () => {
    render(<Screen id={null} rows={2} />);
    act(() => void vi.advanceTimersByTime(100));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
