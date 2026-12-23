/** The shortest time between two update checks that sync starts. */
export const CHECK_EVERY_MS = 24 * 60 * 60 * 1000;

/**
 * Whether a check is due: none was tried yet, the last try was at least 24 hours ago, or the saved time is unreadable
 * or in the future (a wrong clock must not stop checks for good).
 */
export function checkDue(lastAttemptAt: string | null, now: Date): boolean {
  if (lastAttemptAt === null) return true;
  const last = Date.parse(lastAttemptAt);
  if (Number.isNaN(last)) return true;
  const elapsed = now.getTime() - last;
  return elapsed < 0 || elapsed >= CHECK_EVERY_MS;
}
