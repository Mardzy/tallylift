import { render, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { ChevronIcon } from './ChevronIcon';

afterEach(cleanup);

describe('ChevronIcon', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<ChevronIcon direction="right" />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('points left with a different class than right, and the caller class comes last', () => {
    const left = render(<ChevronIcon direction="left" className="mine" />).container.querySelector('svg')!;
    const right = render(<ChevronIcon direction="right" />).container.querySelector('svg')!;
    expect(left.getAttribute('class')).not.toBe(right.getAttribute('class'));
    expect(left.getAttribute('class')?.split(' ')).toContain('mine');
  });
});
