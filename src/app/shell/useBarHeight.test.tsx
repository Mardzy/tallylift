import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { barHeightVar } from '../../ui';
import * as React from 'react';
import { useBarHeight } from './useBarHeight';

function Bar() {
  const ref = React.useRef<HTMLElement>(null);
  useBarHeight(ref);
  return <nav ref={ref} />;
}

const rootValue = () => document.documentElement.style.getPropertyValue(barHeightVar);

describe('useBarHeight', () => {
  afterEach(() => vi.restoreAllMocks());

  it('writes the measured height of the bar and removes it when the bar goes away', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 72 } as DOMRect);
    const { unmount } = render(<Bar />);
    expect(rootValue()).toBe('72px');
    unmount();
    expect(rootValue()).toBe('');
  });

  it('follows the bar when it changes size', () => {
    let notify: () => void = () => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          notify = cb;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 56 } as DOMRect);
    const { unmount } = render(<Bar />);
    expect(rootValue()).toBe('56px');
    rect.mockReturnValue({ height: 90 } as DOMRect);
    notify();
    expect(rootValue()).toBe('90px');
    unmount();
    vi.unstubAllGlobals();
  });
});
