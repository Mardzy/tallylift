// One `## Cardio` line of the coach plugin's log format, read. A leaf module: parse-log.ts uses it, so it imports nothing
// from the rest of lib/. Writing lines and days is in cardio.ts, which has the format's whole description.
export interface Activity {
  name: string;
  /** Minutes as read (the coach also allows `1.5min`); the app writes whole minutes from 1. */
  minutes: number;
  /** kcal as read from the note, or null when not given; the app writes whole numbers from 1. */
  calories: number | null;
  /** The free note after the calories, "" when none. */
  note: string;
  /** What sits between the minutes and the note on a line the coach wrote (`@7`, `Z2`, `, 5km`, `, 08:00`), kept as written. */
  details: string;
}

/** The plugin's cardio line, with the part between the minutes and the note captured as one group. */
const CARDIO =
  /^-\s+(.+?)\s+(\d+(?:\.\d+)?)\s*(?:мин|min)(?=[\s,]|$)(\s*(?:@\d{1,2}(?:\.5)?|Z\d)?\s*(?:,\s*[\d.]+\s*[a-zа-яё]+)?\s*(?:,\s*\d{1,2}:\d{2})?)\s*(?:(?:—|--|–)\s*(.*))?$/i;
/** `## Cardio`, or the Russian heading the coach also writes. */
export const CARDIO_HEADING = /^##\s+(?:cardio|кардио)\s*$/i;
/** The coach's rule for a list line (`line.trim().startsWith('- ')`), so the app and the coach count the same lines. */
export const isItem = (line: string) => line.trim().startsWith('- ');
const KCAL = /^(\d+)\s*kcal(?:\s*,\s*(.*))?$/i;

/** One `## Cardio` line as an activity, or null when the coach would not read it either. */
export function parseActivity(line: string): Activity | null {
  const m = CARDIO.exec(line.trim());
  if (!m) return null;
  const [, name = '', minutes = '', details = '', rest = ''] = m;
  const kcal = KCAL.exec(rest.trim());
  return {
    name: name.trim(),
    minutes: Number(minutes),
    calories: kcal ? Number(kcal[1]) : null,
    note: kcal ? (kcal[2] ?? '').trim() : rest.trim(),
    details: details.trim(),
  };
}

/** The activities under `## Cardio` in a day's lines, in the order written. */
export function activitiesIn(lines: readonly string[]): Activity[] {
  const head = lines.findIndex(l => CARDIO_HEADING.test(l));
  if (head === -1) return [];
  let end = lines.findIndex((l, i) => i > head && /^## /.test(l));
  if (end === -1) end = lines.length;
  return lines
    .slice(head + 1, end)
    .map(l => (isItem(l) ? parseActivity(l) : null))
    .filter((a): a is Activity => a !== null);
}
