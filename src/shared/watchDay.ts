import { GRACE_HOUR } from '../../lib/active';
import { nowHour, todayIso } from '../../lib/dates';

/** How often an open window checks whether the day has turned. */
export const DAY_CHECK_MS = 30_000;

/**
 * What the day's data depends on: the date, and whether the hour is past `GRACE_HOUR`, when yesterday's half-finished
 * workout stops being the one in progress. Either turning means Train's data is stale.
 */
export const dayKey = (): string => `${todayIso()}/${nowHour() >= GRACE_HOUR ? 'day' : 'night'}`;

/**
 * Calls `onNewDay` when the date turns or the grace hour passes while the app stays open (#822): on a timer, when the
 * window gets focus and when the page becomes visible again. Returns the way to stop.
 */
export function watchDay(onNewDay: () => void, read: () => string = dayKey): () => void {
  let seen = read();
  const check = () => {
    const now = read();
    if (now === seen) return;
    seen = now;
    onNewDay();
  };
  const timer = setInterval(check, DAY_CHECK_MS);
  const visible = () => {
    if (document.visibilityState === 'visible') check();
  };
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', visible);
  return () => {
    clearInterval(timer);
    window.removeEventListener('focus', check);
    document.removeEventListener('visibilitychange', visible);
  };
}
