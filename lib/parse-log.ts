// Parse one coach log file (athletes/<id>/log/YYYY-MM-DD.md).
// Pure functions, no file access, so they are easy to test.
//
// A log looks like:
//   ---
//   session: Pull A
//   status: done
//   ---
//   ## Plan
//   - Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s
//   ## Actual
//   - Underhand Lat Pulldown: 85x9, 70x10, 70x6 — text after a dash is a note
import { activitiesIn } from './cardio-line.ts';
import type { ExerciseLine, LogSet, ParsedLog } from './types.ts';

/**
 * One set group inside a line. The "x" can be x, ×, Cyrillic х or *.
 *   "85 x 9+"  "70×AMRAP"  "80x10x3" (3 sets)  "BW+10x8"  "BW x 12"
 */
const SET =
  /(BW(?:\s*[+-]\s*\d+(?:\.\d+)?)?|\d+(?:\.\d+)?)\s*[x×х*]\s*(\d+\+?|amrap|max)(?:\s*[x×х*]\s*(\d+)(?!\s*[x×х*]))?/gi;

/** A note starts at " — ", " – ", " -- " or " - " and never holds sets. */
const NOTE = /\s+(?:—|–|--?)\s+/;

/**
 * The coach's miss marker, "(miss: 3rd at 60x5)" or "(срыв: ...)", only recognised at the end of the sets
 * (before any note). It describes the line's last set and never holds sets of its own: the coach's validator
 * strips it before reading the sets, and so does everything here.
 */
export const MISS = /\s*\((?:срыв|miss)\s*:[^)]*\)\s*$/i;
/** A miss marker anywhere, so one with " - " inside ("(miss: 60x5 - grinder)") is not cut by the note rule. */
const MISS_AT = /\s*\((?:срыв|miss)\s*:[^)]*\)/i;

/**
 * A line's body split into its sets, the miss marker and the note (each as written, note with its dash).
 * A marker is the end of the sets when only a note or nothing follows it; a dash inside it starts no note.
 */
export function splitLine(body: string): { sets: string; miss: string; note: string } {
  const m = body.match(MISS_AT);
  if (m?.index !== undefined) {
    const before = body.slice(0, m.index);
    const after = body.slice(m.index + m[0].length);
    if (!NOTE.test(before) && (!after.trim() || after.search(NOTE) === 0))
      return { sets: before, miss: m[0].trim(), note: after.trim() ? after : '' };
  }
  const at = body.match(NOTE)?.index;
  let sets = at === undefined ? body : body.slice(0, at);
  const note = at === undefined ? '' : body.slice(at);
  const miss = sets.match(MISS)?.[0] ?? '';
  if (miss) sets = sets.slice(0, sets.length - miss.length);
  return { sets, miss: miss.trim(), note };
}

/** A front-matter field, e.g. `session: Pull A`. */
export function field(markdown: string, name: string): string | undefined {
  return markdown.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'))?.[1]?.trim();
}

/** The text under a "## Name" heading, up to the next heading. */
export function section(markdown: string, name: string): string {
  const after = markdown.split(new RegExp(`^## ${name}\\s*$`, 'm'))[1] ?? '';
  return after.split(/^## /m)[0] ?? '';
}

/** The sets in the part of a line before any note and miss marker. */
export function parseSets(text: string): LogSet[] {
  const sets: LogSet[] = [];
  for (const [, load = '', reps = '', times] of splitLine(text).sets.matchAll(SET)) {
    const set = { load: load.replace(/\s+/g, '').replace(/^bw/i, 'BW'), reps };
    for (let i = 0; i < Number(times ?? 1); i++) sets.push({ ...set });
  }
  return sets;
}

/** The exercise lines of one section. */
export function exerciseLines(markdown: string, name: string): ExerciseLine[] {
  const lines: ExerciseLine[] = [];
  for (const line of section(markdown, name).split('\n')) {
    const m = line.match(/^-\s*([^:]+):\s*(.+)$/);
    if (!m) continue;
    const note = splitLine(m[2] ?? '')
      .note.replace(/^\s*(?:—|–|--?)\s+/, '')
      .trim();
    lines.push({ exercise: (m[1] ?? '').trim(), sets: parseSets(m[2] ?? ''), ...(note && { note }) });
  }
  return lines;
}

/** The activity lines under `## Cardio` (any case, or the coach's Russian heading), counted as the coach does. */
function cardioCount(md: string): number {
  const lines = md.split('\n');
  const head = lines.findIndex(l => /^##\s+(?:cardio|кардио)\s*$/i.test(l));
  if (head === -1) return 0;
  let n = 0;
  for (const l of lines.slice(head + 1)) {
    if (/^## /.test(l)) break;
    if (l.trim().startsWith('- ')) n++;
  }
  return n;
}

/** A day that has activities and nothing else: no sets, no plan, so a session can still be planned on it. */
export function isCardioOnlyLog(log: ParsedLog): boolean {
  return (log.cardio ?? 0) > 0 && !log.plan.length && !log.freePlan && !log.actual.some(a => a.sets.length);
}

/**
 * Whether `## Warmup` holds logged sets (#971). Free text there (a hand-written "bike 5 minutes") is not a logged
 * warm-up, so it neither pins the day's plan to its date nor stands in a merge's way.
 */
export const hasWarmupSets = (markdown: string): boolean =>
  exerciseLines(markdown.replace(/\r\n?/g, '\n'), 'Warmup').some(l => l.sets.length);

/** Everything the page needs from one log file. */
export function parseLog(markdown: string): ParsedLog {
  const md = markdown.replace(/\r\n?/g, '\n');
  const plan = exerciseLines(md, 'Plan');
  const warmup = exerciseLines(md, 'Warmup');
  return {
    session: field(md, 'session') || 'Session',
    status: field(md, 'status') ?? null,
    plan,
    ...(!plan.length && section(md, 'Plan').trim() ? { freePlan: true as const } : {}),
    actual: exerciseLines(md, 'Actual'),
    ...(warmup.length ? { warmup } : {}),
    cardio: cardioCount(md),
    ...(section(md, 'Cardio').trim() || section(md, 'Notes').trim() || hasWarmupSets(md)
      ? { held: true as const }
      : {}),
    activities: activitiesIn(md.split('\n')),
  };
}

/**
 * Exercise names and aliases from the coach plugin's exercises.md table
 * (`| Exercise | Aliases | ...`, aliases separated by ";"), as lower-case name → canonical name.
 */
export function parseAliases(markdown: string): Map<string, string> {
  const aliases = new Map<string, string>();
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const [, name = '', others = ''] = line.split('|').map(c => c.trim());
    if (!line.startsWith('|') || !name || name === 'Exercise' || /^-+$/.test(name)) continue;
    for (const alias of [name, ...others.split(';')]) {
      const key = alias.trim().toLowerCase();
      if (key && !aliases.has(key)) aliases.set(key, name);
    }
  }
  return aliases;
}

/** One row of the coach plugin's exercises.md. */
export interface CoachRow {
  name: string;
  aliases: string[];
  /** Equipment tokens as written ("barbell", "machine:leg-press"). */
  equipment: string[];
  muscles: string[];
}

/** The rows of exercises.md (`| Exercise | Aliases | Equipment | Muscles | Main |`), in file order. */
export function parseCoachRows(markdown: string): CoachRow[] {
  const split = (c = '') =>
    c
      .split(';')
      .map(x => x.trim())
      .filter(Boolean);
  const rows: CoachRow[] = [];
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const [, name = '', aliases = '', equipment = '', muscles = ''] = line.split('|').map(c => c.trim());
    if (!line.startsWith('|') || !name || name === 'Exercise' || /^-+$/.test(name)) continue;
    rows.push({ name, aliases: split(aliases), equipment: split(equipment), muscles: split(muscles) });
  }
  return rows;
}

/** The log with every exercise renamed to its canonical name. */
export function applyAliases(log: ParsedLog, aliases: Map<string, string>): ParsedLog {
  const rename = (lines: ExerciseLine[]) =>
    lines.map(l => ({ ...l, exercise: aliases.get(l.exercise.toLowerCase()) ?? l.exercise }));
  return {
    ...log,
    plan: rename(log.plan),
    actual: rename(log.actual),
    ...(log.warmup && { warmup: rename(log.warmup) }),
  };
}
