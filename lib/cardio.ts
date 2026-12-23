// Activities (a run, a spin class, a hockey game) in a day's log, in the coach plugin's own `## Cardio` format.
// Pure: takes the file's text (or null for a new day) and returns the new text.
//
// The plugin's grammar (`CARDIO_RE` in its `scripts/lib/parse-log.mjs`), one line per activity:
//   - <name> <n>min[ @rpe | Zn][, <distance>][, HH:MM][ — note]
// It has no calories field, so calories are written first in the note as `<n> kcal` ("- Spin 45min — 520 kcal, hard
// class") and split out again when reading. What the app does not edit (rpe, zone, distance, time) is kept as written.
// A day with only activities is `session: Cardio`, `status: done`, with no `## Actual`; the plugin never counts it
// as a session. See lib/store/CONTRACT.md.
import { fromLines, isEmptyDay, swapPlan, toLines } from './log-set.ts';
import { isCardioOnlyLog, parseLog, section } from './parse-log.ts';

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
const HEADING = /^##\s+(?:cardio|кардио)\s*$/i;
const NOTES_HEADING = /^##\s+(?:notes|заметки)\s*$/i;
/** The coach's rule for a list line (`line.trim().startsWith('- ')`), so the app and the coach count the same lines. */
const isItem = (line: string) => line.trim().startsWith('- ');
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

/** The activities of a day, in the order written. */
export function activitiesOf(markdown: string): Activity[] {
  const lines = toLines(markdown);
  const range = cardioRange(lines);
  if (!range) return [];
  return lines
    .slice(range[0] + 1, range[1])
    .map(l => (isItem(l) ? parseActivity(l) : null))
    .filter((a): a is Activity => a !== null);
}

/** The coach reads `name` back as typed: a name holding a duration or a dash ("Run 5min", "A — B") would not be. */
export function nameReadsBack(name: string): boolean {
  const n = name.trim();
  const back = parseActivity(`- ${n} 1min`);
  return back !== null && back.name === n && back.minutes === 1 && back.calories === null && back.note === '';
}

export type ActivityInput = Pick<Activity, 'name' | 'minutes'> & Partial<Pick<Activity, 'calories' | 'note'>>;

/** The line as the coach plugin writes it, or an error naming what is wrong. */
export function formatActivity({ name, minutes, calories = null, note = '' }: ActivityInput): string {
  const n = name.trim();
  const text = note.trim();
  if (!n || /[\n\r]/.test(n)) throw new Error('activity name is empty or has a line break');
  if (!Number.isSafeInteger(minutes) || minutes < 1)
    throw new Error('duration must be a whole number of minutes from 1');
  if (calories !== null && (!Number.isSafeInteger(calories) || calories < 1))
    throw new Error('calories must be a whole number from 1');
  if (/[\n\r]/.test(text)) throw new Error('note has a line break');
  const tail = [calories === null ? '' : `${calories} kcal`, text].filter(Boolean).join(', ');
  const line = `- ${n} ${minutes}min${tail ? ` — ${tail}` : ''}`;
  // A name such as "Run 5 min" would be read as a different line by the coach.
  const back = parseActivity(line);
  if (calories === null && /^\d+\s*kcal\b/i.test(text))
    throw new Error('the note starts with a calories figure: put it in the calories field');
  if (!back || back.name !== n || back.minutes !== minutes || back.calories !== calories || back.note !== text)
    throw new Error(`"${n}" cannot be written as a cardio line (a name with a duration or a dash in it?)`);
  return line;
}

/** `status: done` in the front matter (and only there) turned into `status: planned`; every other byte stays, CRLF too. */
function statusPlanned(markdown: string): string {
  const lines = markdown.split('\n');
  if (lines[0]?.trimEnd() !== '---') return markdown;
  const close = lines.findIndex((l, i) => i > 0 && l.trimEnd() === '---');
  for (let i = 1; i < (close === -1 ? lines.length : close); i++)
    lines[i] = (lines[i] ?? '').replace(/^status:[ \t]*(["']?)done\1[ \t]*(\r?)$/, 'status: planned$2');
  return lines.join('\n');
}

/** [head, end) of `## Cardio`, or null. `end` is the next heading or the end of the file. */
function cardioRange(lines: string[]): [number, number] | null {
  const head = lines.findIndex(l => HEADING.test(l));
  if (head === -1) return null;
  let end = lines.findIndex((l, i) => i > head && /^## /.test(l));
  if (end === -1) end = lines.length;
  return [head, end];
}

/**
 * Add one activity to the day's `## Cardio`, creating the section, or the day, when missing. Nothing else changes.
 * A string is a whole line as the coach wrote it (what `removeActivityFromLog` hands back), put back as it was.
 */
export function addActivityToLog(markdown: string | null, date: string, activity: ActivityInput | string): string {
  const line = typeof activity === 'string' ? rawLine(activity) : formatActivity(activity);
  if (markdown === null || !markdown.trim())
    return `---\ndate: ${date}\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n${line}\n`;

  const lines = toLines(markdown);
  const range = cardioRange(lines);
  if (range) {
    // After the last line with content, so blank lines before the next heading stay where they are.
    let at = range[1];
    while (at > range[0] + 1 && !(lines[at - 1] ?? '').trim()) at--;
    lines.splice(at, 0, line);
  } else {
    // The coach's order is Plan, Actual, Cardio, Notes.
    const notes = lines.findIndex(l => NOTES_HEADING.test(l));
    if (notes === -1) lines.push('', '## Cardio', line);
    else lines.splice(notes, 0, '## Cardio', line, '');
  }
  return fromLines(lines, markdown);
}

/** A line to put back: one line, a list item the coach reads as an activity. */
function rawLine(line: string): string {
  const l = line.trim();
  if (/[\n\r]/.test(l) || !isItem(l) || !parseActivity(l)) throw new Error('not a cardio line');
  return l;
}

/**
 * Remove the activity at `index` (counting activities, in the order written) and return the new text and the line
 * removed, so a delete can be undone. A day left with no sets and no activity is `planned`, never `done` with
 * nothing logged (the coach rejects that); the store removes a day left with nothing at all.
 */
export function removeActivityFromLog(markdown: string, index: number): { text: string; removed: string } {
  const lines = toLines(markdown);
  const range = cardioRange(lines);
  const hit =
    range &&
    lines
      .map((l, i) => ({ l, i }))
      .filter(({ l, i }) => i > range[0] && i < range[1] && isItem(l) && parseActivity(l))
      .at(index);
  if (!hit) throw new Error(`no activity ${index + 1} in this day`);
  lines.splice(hit.i, 1);
  let text = fromLines(lines, markdown);
  const bare = !section(text.replace(/\r\n?/g, '\n'), 'Actual').trim() && !activitiesOf(text).length;
  if (bare && !isEmptyDay(text)) text = statusPlanned(text);
  return { text, removed: hit.l };
}

/**
 * The planned session `plan` (a whole day file, from `planText`) put on a cardio-only day: the coach's own rule
 * (its `plan` skill adds `## Plan` and sets `status: planned`, keeping the cardio). It is `swapPlan`, so everything
 * else in the day stays as written (cardio, notes, other front matter and sections); only `session:`, `## Plan` and
 * `status: done` (nothing logged yet, so not done) change. Null when the day is not cardio only.
 */
export function planOverCardio(existing: string, plan: string): string | null {
  if (!isCardioOnlyLog(parseLog(existing))) return null;
  return statusPlanned(swapPlan(existing, plan));
}
