import * as React from 'react';
import { barHeightVar } from '../../ui';

/**
 * Writes the bottom bar's real height (inset included) to `--tl-bar-height` on the page, so the room kept above it
 * (content padding, the AI button, scroll margins) follows the bar when a larger system font makes it taller than its
 * minimum. The variable is removed when the bar goes away.
 */
export function useBarHeight(ref: React.RefObject<HTMLElement | null>): void {
  React.useEffect(() => {
    const bar = ref.current;
    if (!bar) return undefined;
    const root = document.documentElement.style;
    const measure = () => root.setProperty(barHeightVar, `${bar.getBoundingClientRect().height}px`);
    measure();
    if (typeof ResizeObserver === 'undefined') return () => root.removeProperty(barHeightVar);
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.removeProperty(barHeightVar);
    };
  }, [ref]);
}
