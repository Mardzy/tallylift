/** How many animation frames a restore waits for the page to grow tall enough before giving up. */
export const RESTORE_FRAMES = 30;

/** Where each screen was scrolled to when it was left, by route. */
export type Positions = Map<string, number>;

/** The route a link's `#/...` address names. */
export const routeOf = (href: string | null): string | null => (href === null ? null : href.replace(/^#\//, ''));

/**
 * Where a screen opened from a link should start: the position it was left at when the link is the Back of the screen
 * just left (so Back from an exercise returns to the list where it was), otherwise its top.
 */
export function startPosition(positions: Positions, route: string, left: { back: string | null } | null): number {
  return left !== null && routeOf(left.back) === route ? (positions.get(route) ?? 0) : 0;
}

/**
 * Scrolls to `y`, and tries again each frame while the page is still too short to reach it (a list that draws after
 * its data). Returns the function that stops trying.
 */
export function scrollWhenReachable(y: number): () => void {
  window.scrollTo(0, y);
  let frames = 0;
  let id = 0;
  const step = () => {
    if (Math.abs(window.scrollY - y) < 1 || ++frames > RESTORE_FRAMES) return;
    window.scrollTo(0, y);
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}
