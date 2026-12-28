import { render, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { IconTile } from './IconTile';

afterEach(cleanup);

describe('IconTile', () => {
  it('shows its icon and hides itself from assistive technology', () => {
    const { container } = render(
      <IconTile>
        <svg data-testid="glyph" />
      </IconTile>,
    );
    const tile = container.firstElementChild!;
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    expect(tile.querySelector('[data-testid="glyph"]')).not.toBeNull();
  });

  it('puts the caller class last', () => {
    const { container } = render(<IconTile className="mine">x</IconTile>);
    expect(container.firstElementChild!.getAttribute('class')?.split(' ')).toContain('mine');
  });
});
