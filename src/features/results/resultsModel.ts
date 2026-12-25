import { MONTHS, formatDate } from '../../../lib/dates';
import type { Logs } from '../../../lib/types';
import type { IconTileColour } from '../../ui';
import { strings } from './strings';

export interface DayRow {
  /** ISO date, the day's link. */
  day: string;
  session: string;
  /** The day as people read it, "Dec. 11 '26". */
  date: string;
  sets: number;
  /** The day is today or later, so with no sets it is still to come, not missed. */
  upcoming: boolean;
  tile: IconTileColour;
}

export interface MonthGroup {
  /** "2026-12", unique per group. */
  key: string;
  /** "Dec. 2026". */
  label: string;
  days: DayRow[];
}

const SESSION_TILES: Record<string, IconTileColour> = {
  'push a': 'blue',
  'pull a': 'red',
  'push b': 'green',
  'pull b': 'yellow',
  legs: 'orange',
};

/** The tile of a session, as in the design's colour table; unknown sessions are red. */
export const tileFor = (session: string): IconTileColour => SESSION_TILES[session.toLowerCase()] ?? 'red';

/** "2026-W50" gives "Week 50, 2026", "2026-W50-mock" adds " (dry run)". Any other id is returned as it is. */
export function reviewLabel(id: string): string {
  const m = id.match(/^(\d{4})-W(\d{1,2})(-mock)?$/);
  if (!m) return id;
  return strings.review({ week: Number(m[2]), year: m[1]! }) + (m[3] ? strings.reviewDryRun : '');
}

/** Review ids newest first (the store lists them oldest first). */
export const newestFirst = (ids: readonly string[]): string[] => [...ids].reverse();

/** Every day of the log, newest first, in one group per month. A day with no sets has 0 `sets`; from `today` on it is `upcoming`. */
export function groupByMonth(logs: Logs, today: string): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const day of Object.keys(logs).sort().reverse()) {
    const log = logs[day];
    if (!log) continue;
    const key = day.slice(0, 7);
    const row: DayRow = {
      day,
      session: log.session,
      date: formatDate(day),
      sets: log.actual.reduce((n, line) => n + line.sets.length, 0),
      upcoming: day >= today,
      tile: tileFor(log.session),
    };
    const last = groups.at(-1);
    if (last?.key === key) last.days.push(row);
    else {
      const [year = '', month = '1'] = key.split('-');
      const label = strings.month({ month: MONTHS[Number(month) - 1] ?? month, year });
      groups.push({ key, label, days: [row] });
    }
  }
  return groups;
}

/** Months drawn at first, and added by each Show earlier. */
export const MONTHS_PER_PAGE = 3;

/**
 * The newest `shown` months, plus any older ones needed so the picked day's month is drawn too
 * (a day opened by link must stay in the list and highlighted).
 */
export function visibleMonths(months: readonly MonthGroup[], shown: number, pickedDay: string | null): MonthGroup[] {
  const pickedAt = pickedDay === null ? -1 : months.findIndex(m => m.key === pickedDay.slice(0, 7));
  return months.slice(0, Math.max(shown, pickedAt + 1));
}

/** Reviews drawn at first, and added by each Show earlier reviews. */
export const REVIEWS_PER_PAGE = 4;

/** The newest `shown` review ids, plus any older ones needed so the picked review stays in the list. */
export function visibleReviews(ids: readonly string[], shown: number, picked: string | null): string[] {
  const pickedAt = picked === null ? -1 : ids.indexOf(picked);
  return ids.slice(0, Math.max(shown, pickedAt + 1));
}
