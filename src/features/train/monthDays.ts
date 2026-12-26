import type { Logs } from '../../../lib/types';

/** What the calendar marks on a day. */
export interface CalendarDay {
  /** ISO date. */
  date: string;
  /** Day of the month. */
  day: number;
  /** 0 for Monday to 6 for Sunday. */
  weekdayIndex: number;
  today: boolean;
  /** The session with sets logged on this day, or null. */
  done: string | null;
  /** The session planned on this day and not started, or null. */
  planned: string | null;
  /** The planned session was not done: its day has passed, or it was skipped. */
  missed: boolean;
  /** The day has an activity (a run, a class). */
  activity: boolean;
}

export interface Month {
  /** Empty cells before the 1st, in a week that starts on Monday. */
  blanks: number;
  days: CalendarDay[];
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12" → [2026, 12]. */
export const monthParts = (month: string): [number, number] => month.split('-').map(Number) as [number, number];

export const monthOf = (date: string): string => date.slice(0, 7);

/** The month `by` months away, as "yyyy-mm". */
export function shiftMonth(month: string, by: number): string {
  const [y, m] = monthParts(month);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** 0 for Monday to 6 for Sunday. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return (new Date(y, m - 1, d).getDay() + 6) % 7;
}

/** Whether a day holds sets, or else a plan that has not been started, and whether that plan was missed. */
export function dayMarks(
  log: Logs[string] | undefined,
  past: boolean,
): Pick<CalendarDay, 'done' | 'planned' | 'missed' | 'activity'> {
  const started = !!log?.actual.some(a => a.sets.length);
  const planned = !!log && !started && log.plan.length > 0;
  return {
    done: log && started ? log.session : null,
    planned: planned ? log.session : null,
    missed: planned && (past || log.status === 'skipped'),
    activity: !!log?.activities?.length,
  };
}

/** The days of `month` ("yyyy-mm"), Monday-first, with what each one holds. */
export function monthDays(month: string, logs: Logs, today: string): Month {
  const [y, m] = monthParts(month);
  const length = new Date(y, m, 0).getDate();
  const days = Array.from({ length }, (_, i): CalendarDay => {
    const date = `${month}-${pad(i + 1)}`;
    return {
      date,
      day: i + 1,
      weekdayIndex: weekdayOf(date),
      today: date === today,
      ...dayMarks(logs[date], date < today),
    };
  });
  return { blanks: days[0]!.weekdayIndex, days };
}
