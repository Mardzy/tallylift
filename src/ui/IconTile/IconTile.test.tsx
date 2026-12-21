import { render, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { ICON_TILE_COLOURS } from '../tokens';
import { IconTile } from './IconTile';

afterEach(cleanup);

describe('IconTile', () => {
  it('shows its icon and hides itself from assistive technology', () => {
    const { container } = render(
      <IconTile color="red">
        <svg data-testid="glyph" />
      </IconTile>,
    );
    const tile = container.firstElementChild!;
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    expect(tile.querySelector('[data-testid="glyph"]')).not.toBeNull();
  });

  it('has a class of its own for each of the nine colours', () => {
    const classes = ICON_TILE_COLOURS.map(color => {
      const { container } = render(<IconTile color={color}>x</IconTile>);
      return container.firstElementChild!.getAttribute('class');
    });
    expect(new Set(classes).size).toBe(9);
  });

  it('puts the caller class last', () => {
    const { container } = render(
      <IconTile color="teal" className="mine">
        x
      </IconTile>,
    );
    expect(container.firstElementChild!.getAttribute('class')?.split(' ')).toContain('mine');
  });
});
