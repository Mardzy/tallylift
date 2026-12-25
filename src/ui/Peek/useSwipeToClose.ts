import * as React from 'react';

/** How far a swipe must travel, in px, to count. */
export const SWIPE_DISTANCE = 72;
/** A swipe is mostly along one axis: the other may be at most this share of it. */
const AXIS_RATIO = 0.6;

interface Start {
  x: number;
  y: number;
  /** The scroller was at its top when the touch began: only then does a downward drag mean "close". */
  atTop: boolean;
}

/**
 * Touch handlers that call `onClose` after a swipe down (from the top of the scrolled content) or a swipe left.
 * Taps and scrolls pass through: a swipe counts only when it is long enough and mostly along one axis.
 */
export function useSwipeToClose(onClose: () => void) {
  const start = React.useRef<Start | null>(null);
  const onTouchStart = React.useCallback((e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (e.touches.length !== 1 || !touch) {
      start.current = null;
      return;
    }
    start.current = { x: touch.clientX, y: touch.clientY, atTop: scrollTopOf(e.target, e.currentTarget) <= 0 };
  }, []);
  const onTouchEnd = React.useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const from = start.current;
      const touch = e.changedTouches[0];
      start.current = null;
      if (!from || !touch) return;
      const dx = touch.clientX - from.x;
      const dy = touch.clientY - from.y;
      const down = dy >= SWIPE_DISTANCE && from.atTop && Math.abs(dx) <= dy * AXIS_RATIO;
      const left = -dx >= SWIPE_DISTANCE && Math.abs(dy) <= -dx * AXIS_RATIO;
      if (down || left) onClose();
    },
    [onClose],
  );
  const onTouchCancel = React.useCallback(() => {
    start.current = null;
  }, []);
  return { onTouchStart, onTouchEnd, onTouchCancel };
}

/** The largest scrollTop among the target and its ancestors up to the surface: a scrolled list inside it blocks "down". */
function scrollTopOf(target: EventTarget, surface: HTMLElement): number {
  let top = 0;
  for (let node = target instanceof HTMLElement ? target : null; node; node = node.parentElement) {
    top = Math.max(top, node.scrollTop);
    if (node === surface) break;
  }
  return top;
}
