// Activities (a run, a spin class, a hockey game) in a day's log, in the coach plugin's own `## Cardio` format.
// Pure: takes the file's text (or null for a new day) and returns the new text.
//
// The plugin's grammar (`CARDIO_RE` in its `scripts/lib/parse-log.mjs`), one line per activity:
//   - <name> <n>min[ @rpe | Zn][, <distance>][, HH:MM][ — note]
// It has no calories field, so calories are written first in the note as `<n> kcal` ("- Spin 45min — 520 kcal, hard
// class") and split out again when reading. What the app does not edit (rpe, zone, distance, time) is kept as written.
// A day with only activities is `session: Cardio`, `status: done`, with no `## Actual`; the plugin never counts it
// as a session. See lib/store/CONTRACT.md.
import { activitiesIn, CARDIO_HEADING as HEADING, isItem, parseActivity, type Activity } from './cardio-line.ts';
import { fromLines, isEmptyDay, swapPlan, toLines } from './log-set.ts';
import { isCardioOnlyLog, parseLog, section } from './parse-log.ts';
import type { Logs } from './types.ts';

export { parseActivity, type Activity };

/** The activity at that place in the day is not the one the page showed: the file changed since. Nothing was written. */
export class StaleActivityError extends Error {
  constructor(index: number) {
    super(`activity ${index + 1} is not the one that was shown`);
    this.name = 'StaleActivityError';
  }
}

const same = (a: Activity, b: Activity): boolean =>
  a.name === b.name &&
  a.minutes === b.minutes &&
  a.calories === b.calories &&
  a.note === b.note &&
  a.details === b.details;

const NOTES_HEADING = /^##\s+(?:notes|заметки)\s*$/i;

/** The activities of a day, in the order written. */
export function activitiesOf(markdown: string): Activity[] {
  return activitiesIn(toLines(markdown));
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
 * removed, so a delete can be undone. With `expected` (the activity as the page showed it) it throws `StaleActivityError`
 * and changes nothing when the activity at `index` is a different one. A day left with no sets and no activity is `planned`, never `done` with
 * nothing logged (the coach rejects that); the store removes a day left with nothing at all.
 */
export function removeActivityFromLog(
  markdown: string,
  index: number,
  expected?: Activity,
): { text: string; removed: string } {
  const lines = toLines(markdown);
  const range = cardioRange(lines);
  const hit =
    range &&
    lines
      .map((l, i) => ({ l, i }))
      .filter(({ l, i }) => i > range[0] && i < range[1] && isItem(l) && parseActivity(l))
      .at(index);
  if (!hit) throw new Error(`no activity ${index + 1} in this day`);
  // The page's list can be older than the file (a sync, the coach, another device): delete only what was shown.
  const there = parseActivity(hit.l);
  if (expected && (!there || !same(there, expected))) throw new StaleActivityError(index);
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

/** A day file cut into its front matter (one entry per key, continuation lines kept), opening text and `##` sections. */
function dayParts(markdown: string) {
  const lines = toLines(markdown);
  const close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  const front: { key: string; lines: string[] }[] = [];
  for (const line of close === -1 ? [] : lines.slice(1, close)) {
    const key = /^([^\s:#][^:]*):/.exec(line)?.[1];
    if (key !== undefined || !front.length) front.push({ key: key ?? '', lines: [line] });
    else front.at(-1)!.lines.push(line);
  }
  const opening: string[] = [];
  const sections: { head: string; body: string[] }[] = [];
  for (const line of lines.slice(close + 1)) {
    if (/^## /.test(line)) sections.push({ head: line, body: [] });
    else (sections.at(-1)?.body ?? opening).push(line);
  }
  return { front, opening, sections };
}

/** Lines without the blank ones around them. */
const trimmed = (lines: string[]) => {
  const from = lines.findIndex(l => l.trim());
  return from === -1 ? [] : lines.slice(from, lines.findLastIndex(l => l.trim()) + 1);
};

/**
 * A whole planned day moved onto a day with only activities (training early, #878). Unlike `planOverCardio`, whose
 * plan is a new one, `plan` is a file being removed, so everything in both is kept: the plan's file, then what the
 * activity day adds to it. On a front-matter key both have, the activity day's value stays (it is what happened on
 * that date), except `date`, `session` and `status`, which are the plan's. Null when `existing` is not cardio only.
 */
export function planOntoActivities(existing: string, plan: string): string | null {
  if (!isCardioOnlyLog(parseLog(existing))) return null;
  const day = dayParts(existing);
  const moved = dayParts(plan);
  const ofPlan = ['date', 'session', 'status'];
  const front = moved.front.map(f => (ofPlan.includes(f.key) ? f : (day.front.find(d => d.key === f.key) ?? f)));
  front.push(...day.front.filter(d => !moved.front.some(f => f.key === d.key)));
  const sections = moved.sections.map(x => ({ head: x.head, body: trimmed(x.body) }));
  for (const added of day.sections) {
    const body = trimmed(added.body);
    const match = sections.find(x => x.head.trim().toLowerCase() === added.head.trim().toLowerCase());
    if (match) match.body.push(...body);
    else sections.push({ head: added.head, body });
  }
  const blocks = [
    ['---', ...front.flatMap(f => f.lines), '---'],
    trimmed([...moved.opening, ...day.opening]),
    ...sections.map(x => [x.head, ...x.body]),
  ];
  const lines = blocks.filter(b => b.length).flatMap((b, n) => (n ? ['', ...b] : b));
  return statusPlanned(fromLines(lines, plan));
}

/** An activity done before, as the form offers it again: what it was called and what it was last time. */
export interface RememberedActivity {
  name: string;
  minutes: number;
  calories: number | null;
}

/**
 * The names used before, most recent first, each with the minutes and calories of the last time it was done.
 * Names are compared case-insensitively ("hockey" and "Hockey" are one) and shown as last written. Read from the
 * logs' `## Cardio` lines: nothing is stored apart from them. `limit` keeps the list short for a phone.
 */
export function rememberedActivities(logs: Logs, limit = 12): RememberedActivity[] {
  const seen = new Set<string>();
  const out: RememberedActivity[] = [];
  for (const date of Object.keys(logs).sort().reverse()) {
    // Within a day the last line written is the most recent.
    for (const a of [...(logs[date]?.activities ?? [])].reverse()) {
      const key = a.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ name: a.name, minutes: a.minutes, calories: a.calories });
      if (out.length >= limit) return out;
    }
  }
  return out;
}
