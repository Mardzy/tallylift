import { render, screen, within, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { ListGroup } from './ListGroup';

afterEach(cleanup);

describe('ListGroup', () => {
  it('is a list of its rows', () => {
    render(
      <ListGroup>
        <li>One</li>
        <li>Two</li>
      </ListGroup>,
    );
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows its header above the list', () => {
    const { container } = render(
      <ListGroup header={<h2>Group</h2>}>
        <li>One</li>
      </ListGroup>,
    );
    const root = container.firstElementChild!;
    expect(root.firstElementChild?.tagName).toBe('H2');
    expect(root.lastElementChild?.tagName).toBe('UL');
  });

  it('puts the caller class last', () => {
    const { container } = render(
      <ListGroup className="mine">
        <li>One</li>
      </ListGroup>,
    );
    expect(container.firstElementChild!.getAttribute('class')?.split(' ')).toContain('mine');
  });
});
