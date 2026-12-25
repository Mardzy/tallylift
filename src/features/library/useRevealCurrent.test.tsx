import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRevealCurrent } from './useRevealCurrent';

const scrollIntoView = vi.fn();
afterEach(() => scrollIntoView.mockClear());

function List({ id }: { id: string | null }) {
  const ref = useRevealCurrent<HTMLDivElement>(id, 2);
  return (
    <div ref={ref}>
      <a href="#a">A</a>
      <a href="#b" aria-current="page">
        B
      </a>
    </div>
  );
}

describe('useRevealCurrent', () => {
  it('scrolls the current row into view when an exercise is open', () => {
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(<List id="b" />);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });
  it('leaves the list alone when none is open', () => {
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(<List id={null} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
