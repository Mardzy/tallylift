import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PeekCrashed } from './PeekCrashed';

afterEach(cleanup);

describe('PeekCrashed', () => {
  it('closes the peek and paints nothing', () => {
    const onClose = vi.fn();
    const { container } = render(<PeekCrashed onClose={onClose} />);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toBe('');
  });
});
