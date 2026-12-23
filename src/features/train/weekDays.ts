export interface WeekDay {
  /** ISO date. */
  date: string;
  /** Day of the month. */
  day: number;
  /** 0 for Monday to 6 for Sunday. */
  weekdayIndex: number;
  /** A workout is logged on this day. */
  logged: boolean;
  today: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The days of a log that count as having a workout in the week strip: today and earlier, never a plan ahead (#31). */
export const datesUpTo = (logs: Record<string, unknown>, today: string): string[] =>
  Object.keys(logs).filter(d => d <= today);

/** The seven days of the week that holds `today` (ISO), Monday first, marked with the days that have a log. */
export function weekDays(today: string, loggedDates: readonly string[]): WeekDay[] {
  const [y, m, d] = today.split('-').map(Number) as [number, number, number];
  const base = new Date(y, m - 1, d);
  const sinceMonday = (base.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(y, m - 1, d - sinceMonday + i);
    const date = toIso(day);
    return {
      date,
      day: day.getDate(),
      weekdayIndex: i,
      logged: loggedDates.includes(date),
      today: date === today,
    };
  });
}
