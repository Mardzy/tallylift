import * as React from 'react';
import { lastMoveWasTraversal } from '../../shared/forms/historyGuard';
import { scrollWhenReachable, startPosition, type Positions } from './scrollMemory';

/**
 * Where a screen starts. A screen opened from a link or a tab starts at its top, except through the Back link of the
 * screen just left, which returns to where it was left (an exercise's Back to the list). Back and Forward leave the
 * position to the browser.
 */
export function useScrollOnRoute(route: string, back: string | null) {
  const positions = React.useRef<Positions>(new Map());
  const current = React.useRef(route);
  const left = React.useRef<{ back: string | null } | null>(null);

  // The scroll events after a route change belong to the new route, so this runs before them.
  React.useLayoutEffect(() => {
    current.current = route;
  }, [route]);

  React.useEffect(() => {
    const onScroll = () => positions.current.set(current.current, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    const from = left.current;
    left.current = { back };
    if (lastMoveWasTraversal()) return;
    return scrollWhenReachable(startPosition(positions.current, route, from));
    // `back` follows `route`; only a route change moves the scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);
}
