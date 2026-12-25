// yyyy-mm-dd in files and in every date text box; "Dec. 8 '26" (formatDate) wherever a date is only shown.
/** The text a date box shows for an ISO date: yyyy-mm-dd, the one unambiguous, locale-neutral shape. */
export const formatDateInput = (iso: string): string => iso;

/**
 * Parse typed date text to ISO, or null when it isn't a real date. Takes yyyy-mm-dd (the shown shape) and, for
 * habit, dd/mm/yyyy (also "." or "-" separators, 1-digit day and month): the year's place tells them apart.
 */
export function parseDateInput(text: string): string | null {
  const t = text.trim();
  const ymd = t.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
  const dmy = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  const m = ymd ? [ymd[1], ymd[2], ymd[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : null;
  if (!m) return null;
  const [y, mo, d] = [Number(m[0]), Number(m[1]), Number(m[2])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** True for a real calendar date written yyyy-mm-dd: not 2026-13-45, not 2026-02-30, not text. */
export function isIsoDate(text: string): boolean {
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/** The device's local date as ISO. The only place that reads the clock: everything else takes the date as an argument. */
export const todayIso = (): string => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};

/** Whole years between a birth date and `on` (both ISO). */
export function ageOn(birth: string, on: string): number {
  const [by, bm, bd] = birth.split('-').map(Number) as [number, number, number];
  const [y, m, d] = on.split('-').map(Number) as [number, number, number];
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

/** Month names live here only, so a later translation changes one place. */
export const MONTHS = [
  'Jan.',
  'Feb.',
  'Mar.',
  'Apr.',
  'May',
  'Jun.',
  'Jul.',
  'Aug.',
  'Sep.',
  'Oct.',
  'Nov.',
  'Dec.',
] as const;

/** "Dec. 11 '26" for people (an ISO date in, text out). Anything that is not an ISO date is returned unchanged. */
export function formatDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${Number(m[3])} '${m[1]!.slice(2)}`;
}

/** The device's local hour, 0 to 23. With `todayIso`, the only reads of the clock. */
export const nowHour = (): number => new Date().getHours();

/** The ISO date `days` after `iso` (negative for before), in calendar days, clock and time zone free. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
