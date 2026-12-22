import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { probeProperty, useResolvedValue } from './useResolvedValue';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Probe({ value }: { value: string }) {
  const { ref, resolved } = useResolvedValue<HTMLSpanElement>(value);
  return <span ref={ref}>{resolved}</span>;
}

describe('useResolvedValue', () => {
  it('hands the value to the element and shows what the browser computes it to', () => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: (name: string) => (name === probeProperty ? ' #f6f8fa ' : ''),
    } as CSSStyleDeclaration);
    render(<Probe value="var(--colorNeutralBackground2)" />);
    expect(screen.getByText('#f6f8fa').style.getPropertyValue(probeProperty)).toBe('var(--colorNeutralBackground2)');
  });
});
