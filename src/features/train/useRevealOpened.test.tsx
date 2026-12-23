import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRevealOpened } from './useRevealOpened';

const scrollIntoView = vi.fn();
afterEach(() => scrollIntoView.mockClear());

/** Rendered like the app does: keyed by the exercise, so opening another one mounts a fresh card. */
function Card({ id, opened }: { id: string; opened: boolean }) {
  const ref = useRevealOpened<HTMLLIElement>(id, opened);
  return <li ref={ref} />;
}
const Open = ({ id, opened = true }: { id: string; opened?: boolean }) => <Card key={id} id={id} opened={opened} />;

describe('useRevealOpened', () => {
  it('scrolls the card into view when it opens', () => {
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(<Open id="a" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });

  it('does not move the page when Train itself opens (no exercise was opened by the person)', () => {
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(<Open id="a" opened={false} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls again when another exercise is opened (a new card is mounted)', () => {
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    const { rerender } = render(<Open id="a" />);
    rerender(<Open id="b" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });
});
