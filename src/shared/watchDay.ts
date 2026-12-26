import { todayIso } from '../../lib/dates';

/** How often an open window checks whether the date has turned. */
export const DAY_CHECK_MS = 30_000;

/**
 * Calls `onNewDay` with the new date when the device's date changes while the app stays open (#822): on a timer, when
 * the window gets focus and when the page becomes visible again. Returns the way to stop.
 */
export function watchDay(onNewDay: (today: string) => void, read: () => string = todayIso): () => void {
  let seen = read();
  const check = () => {
    const now = read();
    if (now === seen) return;
    seen = now;
    onNewDay(now);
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
