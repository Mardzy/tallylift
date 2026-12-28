// Write one set into a day's log, in the coach log format (see parse-log.ts).
// Pure: takes the file's text (or null for a new day) and returns the new text.
//
// What the app writes must pass the coach plugin's own validator (`scripts/lib/parse-sets.mjs`
// and `scripts/lib/parse-log.mjs` in the plugin), because the coach plans from these files:
//   - a set is written `<load>x<reps>` with a plain Latin x and no spaces; reps are a whole number from 1,
//     load is a number or BW / BW+n / BW-n. No upper limits: a typed 300 kg is the person's call (Paul, 2026-12-20),
//     so the coach's `validate` (which calls past 100 reps or 1000 kg implausible) may flag what it reads;
//   - the day's `status:` is `done` once it has a logged set (the coach ignores sets on a `planned` or
//     `skipped` day). When every set is deleted again it goes back to `planned` (the coach rejects `done`
//     with nothing logged), unless the day has cardio; a day left with nothing at all is removed by the store;
//   - a warm-up set goes under `## Warmup` (#971), which nothing counts: it never changes `status:`;
//   - what the app does not manage is kept as it was: `x<count>` shorthands and `@<rpe>` on sets it does
//     not touch, a trailing `(miss: ...)` marker (a set added after one goes on a new line), the note after
//     the dash, the file's line endings (LF or CRLF), and every other line. Saving a set unchanged returns
//     the text unchanged. A changed set drops its `@<rpe>`, which described the old set.
// See lib/store/CONTRACT.md.
import { asExerciseNote, cleanNote, formatNote, parseNote, withoutSet } from './notes.ts';
import { hasWarmupSets, parseSets, section, splitLine } from './parse-log.ts';
import type { LogSet } from './types.ts';

export interface SetToLog {
  date: string;
  exercise: string;
  /** kg ("62.5"), or "BW" / "BW+10". */
  load: string;
  /** Reps: a whole number ("8"). */
  reps: string;
}

const LOAD = /^(?:\d+(?:\.\d+)?|BW(?:[+-]\d+(?:\.\d+)?)?)$/i;
const LINE = /^-\s*([^:]+):\s*(.+)$/;
/** `@8`, ` @ 8.5`: the coach accepts any spacing around the @. */
const RPE = /\s*@\s*(\d{1,2}(?:\.5)?)\s*$/;

/** Why a set was refused: a code for the screen to word, never a sentence. */
export type SetRejection = 'weight' | 'reps' | 'shape' | 'name';

/** A set `addSetToLog` refuses. `code` says which part; the message is for logs only. */
export class SetRejectedError extends Error {
  constructor(
    readonly code: SetRejection,
    message: string,
  ) {
    super(message);
    this.name = 'SetRejectedError';
  }
}

/** The set as the coach plugin writes it, or an error naming what is wrong. */
export function formatSet(load: string, reps: string): string {
  // A comma-decimal keyboard types "62,5".
  const l = load
    .trim()
    .replace(/\s+/g, '')
    .replace(/^bw/i, 'BW')
    .replace(/(\d),(\d)/, '$1.$2');
  const r = reps.trim();
  if (!LOAD.test(l)) throw new SetRejectedError('weight', 'not a set: weight must be a number, or BW / BW+10');
  if (!/^\d+$/.test(r) || Number(r) < 1)
    throw new SetRejectedError('reps', 'not a set: reps must be a whole number from 1');
  const text = `${l}x${Number(r)}`;
  if (parseSets(text).length !== 1) throw new SetRejectedError('shape', 'not a set (use e.g. 62.5 and 8)');
  return text;
}

/** Split an Actual line's body into set tokens, the miss marker and the note, so each can be kept. */
function splitBody(body: string): { tokens: string[]; miss: string; note: string } {
  const { sets, miss, note } = splitLine(body);
  return {
    tokens: sets
      .split(',')
      .map(t => t.trim())
      .filter(Boolean),
    miss,
    note,
  };
}

const joinBody = (tokens: string[], miss: string, note: string) =>
  `${tokens.join(', ')}${miss ? ` ${miss}` : ''}${note}`;

/** Front-matter `status:` changed to `to` when it is one of `from` (quoted values too). */
function setStatus(lines: string[], from: string[], to: string): void {
  if (lines[0] !== '---') return;
  const close = lines.indexOf('---', 1);
  const re = new RegExp(`^status:\\s*(["']?)(${from.join('|')})\\1\\s*$`);
  for (let i = 1; i < close; i++) {
    if (re.test(lines[i] ?? '')) lines[i] = `status: ${to}`;
  }
}

/** Front-matter `session:` set to `name`; a day with no such line is left as it is. */
function setSession(lines: string[], name: string): void {
  if (lines[0] !== '---') return;
  const close = lines.indexOf('---', 1);
  for (let i = 1; i < close; i++) if (/^session:/.test(lines[i] ?? '')) lines[i] = `session: ${name}`;
}

/** The day's text with its `session:` changed from `from` to `to` (any case, quoted or not); every other byte stays. */
export function renameLogSession(markdown: string, from: string, to: string): string {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---/, front =>
    front.replace(/^(session:[ \t]*)(.*?)([ \t]*)$/m, (line, key: string, value: string, end: string) =>
      value.replace(/^(["'])(.*)\1$/, '$2').toLowerCase() === from.toLowerCase() ? `${key}${to}${end}` : line,
    ),
  );
}

/** A section has a line with content. */
const hasContent = (markdown: string, name: string) =>
  section(markdown.replace(/\r\n?/g, '\n'), name)
    .split('\n')
    .some(l => l.trim());

/** No plan, no sets, no cardio and no notes: what is left of a day the app created once its only set is deleted. */
export function isEmptyDay(markdown: string): boolean {
  return ['Plan', 'Warmup', 'Actual', 'Cardio', 'Notes'].every(s => !hasContent(markdown, s));
}

/** The sections that hold logged sets: the working sets, and the warm-ups before them. */
export type SetSection = 'Actual' | 'Warmup';

/** [head, end) of `## Actual` or `## Warmup`, or null. */
function sectionRange(lines: string[], part: SetSection = 'Actual'): [number, number] | null {
  const head = lines.findIndex(l => new RegExp(`^## ${part}\\s*$`).test(l));
  if (head === -1) return null;
  let end = lines.findIndex((l, i) => i > head && /^## /.test(l));
  if (end === -1) end = lines.length;
  return [head, end];
}

export const toLines = (markdown: string) => markdown.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
/** Lines back to text in the file's own line ending. */
export const fromLines = (lines: string[], original: string) => {
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  return lines.join(eol) + eol;
};

/** A new section goes in the coach's order: Plan, Warmup, Actual, Cardio, Notes. */
function addSection(lines: string[], part: SetSection, line: string): void {
  const after = part === 'Warmup' ? /^## (Actual|Cardio|Notes)\s*$/ : /^## Notes\s*$/;
  const at = lines.findIndex(l => after.test(l));
  if (at === -1) lines.push('', `## ${part}`, line);
  else lines.splice(at, 0, `## ${part}`, line, '');
}

/** `text` added to the exercise's last line in a section (ahead of any miss marker and note), or on a new line. */
function addToSection(lines: string[], part: SetSection, name: string, text: string): void {
  const range = sectionRange(lines, part);
  if (!range) return addSection(lines, part, `- ${name}: ${text}`);
  const [head, end] = range;
  for (let i = end - 1; i > head; i--) {
    const m = (lines[i] ?? '').match(LINE);
    if (!m || (m[1] ?? '').trim().toLowerCase() !== name.toLowerCase()) continue;
    const { tokens, miss, note } = splitBody(m[2] ?? '');
    // A miss marker belongs to the line's last set, so a new set goes on a line of its own.
    if (miss) lines.splice(i + 1, 0, `- ${(m[1] ?? '').trim()}: ${text}`);
    else lines[i] = `- ${(m[1] ?? '').trim()}: ${joinBody([...tokens, text], miss, note)}`;
    return;
  }
  // New exercise: after the section's last line with content.
  let last = end - 1;
  while (last > head && !(lines[last] ?? '').trim()) last--;
  lines.splice(last + 1, 0, `- ${name}: ${text}`);
}

function setLine({ exercise, load, reps }: SetToLog): { name: string; text: string } {
  const name = exercise.trim();
  if (!name || /[:\n]/.test(name)) throw new SetRejectedError('name', 'exercise name is empty or has a colon');
  return { name, text: formatSet(load, reps) };
}

export function addSetToLog(markdown: string | null, set: SetToLog): string {
  const { name, text } = setLine(set);
  if (markdown === null)
    return `---\ndate: ${set.date}\nsession: Session\nstatus: done\n---\n\n## Actual\n- ${name}: ${text}\n`;

  const lines = toLines(markdown);
  setStatus(lines, ['planned', 'skipped'], 'done');
  addToSection(lines, 'Actual', name, text);
  return fromLines(lines, markdown);
}

/** Add a warm-up set to `## Warmup`. `status:` stays: a warm-up alone is not a workout (the coach counts none). */
export function addWarmupToLog(markdown: string | null, set: SetToLog): string {
  const { name, text } = setLine(set);
  if (markdown === null)
    return `---\ndate: ${set.date}\nsession: Session\nstatus: planned\n---\n\n## Warmup\n- ${name}: ${text}\n`;

  const lines = toLines(markdown);
  addToSection(lines, 'Warmup', name, text);
  return fromLines(lines, markdown);
}

export interface SetChange {
  load: string;
  reps: string;
}

/** Exercise names and aliases as lower-case name → canonical name (`parseAliases` of exercises.md). */
export type Aliases = ReadonlyMap<string, string>;

/**
 * Whether a line written under `written` belongs to `exercise`, resolving aliases the way the session does
 * (`applyAliases`), so a set the page shows can be found wherever the coach wrote it.
 */
function sameExercise(written: string, exercise: string, aliases?: Aliases): boolean {
  const canonical = (n: string) => {
    const key = n.trim().toLowerCase();
    return (aliases?.get(key) ?? n.trim()).toLowerCase();
  };
  // Page ids are already canonical, so this is exactly applyAliases' rename (a row name that is also another row's alias goes to that row).
  return canonical(written) === exercise.trim().toLowerCase();
}

/** One token as the sets it stands for, each as its own token ("80x5x3 @8" → three "80x5 @8"). */
function expand(token: string): string[] {
  const sets = parseSets(token);
  if (sets.length <= 1) return [token];
  const rpe = token.match(RPE)?.[1];
  return sets.map(s => `${s.load}x${s.reps}${rpe ? ` @${rpe}` : ''}`);
}

/** The `## Actual` lines of an exercise: where each is, what it holds and how many sets come before it. */
function exerciseRows(lines: string[], exercise: string, aliases?: Aliases, part: SetSection = 'Actual') {
  const range = sectionRange(lines, part);
  const rows = [];
  let before = 0;
  for (let i = (range?.[0] ?? 0) + 1; range && i < range[1]; i++) {
    const m = (lines[i] ?? '').match(LINE);
    if (!m || !sameExercise(m[1] ?? '', exercise, aliases)) continue;
    const body = splitBody(m[2] ?? '');
    const count = parseSets(m[2] ?? '').length;
    rows.push({ i, name: (m[1] ?? '').trim(), ...body, parsed: parseNote(body.note, count), before, count });
    before += count;
  }
  return rows;
}

/** Keep the note of an exercise's removed line (was at `at`) on a line the exercise still has, if any. */
function keepExerciseNote(
  lines: string[],
  at: number,
  note: string,
  exercise: string,
  aliases?: Aliases,
  part: SetSection = 'Actual',
): void {
  const row = exerciseRows(lines, exercise, aliases, part)[0];
  if (!note || !row) return;
  const both = row.i >= at ? [note, row.parsed.text] : [row.parsed.text, note];
  row.parsed.text = both.filter(Boolean).join('; ');
  lines[row.i] = `- ${row.name}: ${joinBody(row.tokens, row.miss, formatNote(row.parsed))}`;
}

/**
 * Change or delete (`change` null) the Nth set (0-based, counted across all of an exercise's
 * lines in `## Actual`, including lines written under one of its aliases). Lines keep their names, notes,
 * miss markers and untouched sets as written; a line left with no sets is removed.
 */
export function updateSetInLog(
  markdown: string,
  exercise: string,
  index: number,
  change: SetChange | null,
  aliases?: Aliases,
  part: SetSection = 'Actual',
): string {
  const replacement = change ? formatSet(change.load, change.reps) : null;
  const lines = toLines(markdown);
  const range = sectionRange(lines, part);
  let seen = 0;
  for (let i = (range?.[0] ?? 0) + 1; range && i < range[1]; i++) {
    const m = (lines[i] ?? '').match(LINE);
    if (!m || !sameExercise(m[1] ?? '', exercise, aliases)) continue;
    const { tokens, miss, note } = splitBody(m[2] ?? '');
    const counts = tokens.map(token => parseSets(token).length);
    const total = counts.reduce((a, b) => a + b, 0);
    if (index >= seen + total) {
      seen += total;
      continue;
    }
    const local = index - seen;
    // Find the token holding the set; expand a counted token ("80x5x3") only when it is touched.
    let k = index - seen;
    let t = 0;
    while (k >= (counts[t] ?? 0)) k -= counts[t++] ?? 0;
    const parts = expand(tokens[t] ?? '');
    const current = parseSets(parts[k] ?? '')[0];
    // Saving a set unchanged leaves the file as it was.
    if (replacement && current && `${current.load}x${current.reps}` === replacement) return markdown;
    if (replacement)
      parts[k] = replacement; // the old @rpe described the old set
    else parts.splice(k, 1);
    tokens.splice(t, 1, ...parts);
    // A deleted set takes its own note with it, and later set notes move up with their sets.
    const notes = parseNote(note, total);
    const kept = !replacement && notes.sets.size ? formatNote(withoutSet(notes, local)) : note;
    if (tokens.length) lines[i] = `- ${(m[1] ?? '').trim()}: ${joinBody(tokens, miss, kept)}`;
    else {
      lines.splice(i, 1);
      keepExerciseNote(lines, i, notes.text, exercise, aliases, part);
    }
    if (part === 'Warmup') return dropEmptySection(fromLines(lines, markdown), part);
    // A day with no set left is not done any more (the coach rejects `done` with nothing logged), unless it has cardio.
    const out = fromLines(lines, markdown);
    if (!hasContent(out, 'Actual') && !hasContent(out, 'Cardio')) {
      setStatus(lines, ['done'], 'planned');
      return fromLines(lines, markdown);
    }
    return out;
  }
  throw new Error(`no set ${index + 1} of "${exercise}" in ## ${part}`);
}

/** The text without the section's heading once nothing is left under it. */
function dropEmptySection(markdown: string, name: SetSection): string {
  if (hasContent(markdown, name)) return markdown;
  const lines = toLines(markdown);
  const [head, end] = sectionRange(lines, name)!;
  lines.splice(head, end - head);
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  return fromLines(lines, markdown);
}

/**
 * Write a note on an exercise (`set` null) or on its Nth set (counted as `updateSetInLog` counts); "" removes it.
 * Only the note tail of the touched lines changes. An exercise note spread over several lines is gathered on the
 * first. An unchanged note returns the text unchanged.
 */
export function setNoteInLog(
  markdown: string,
  exercise: string,
  set: number | null,
  note: string,
  aliases?: Aliases,
): string {
  const lines = toLines(markdown);
  const rows = exerciseRows(lines, exercise, aliases);
  const target = set === null ? rows[0] : rows.find(r => set >= r.before && set < r.before + r.count);
  if (!target) throw new Error(`no set to note for "${exercise}" in ## Actual`);
  const text = cleanNote(note);
  const rewrite = (row: (typeof rows)[number]) => {
    lines[row.i] = `- ${row.name}: ${joinBody(row.tokens, row.miss, formatNote(row.parsed))}`;
  };
  if (set === null) {
    const current = rows.map(r => r.parsed.text).filter(Boolean);
    if (current.join('; ') === text) return markdown;
    for (const row of rows) {
      if (row !== target && !row.parsed.text) continue;
      row.parsed.text = row === target ? asExerciseNote(text) : '';
      rewrite(row);
    }
  } else {
    const at = set - target.before;
    if ((target.parsed.sets.get(at) ?? '') === text.replace(/;/g, ',')) return markdown;
    if (text) target.parsed.sets.set(at, text);
    else target.parsed.sets.delete(at);
    rewrite(target);
  }
  return fromLines(lines, markdown);
}

/** The note now on an exercise (`set` null) or on its Nth set, "" for none. */
export function noteAt(markdown: string, exercise: string, set: number | null, aliases?: Aliases): string {
  const rows = exerciseRows(toLines(markdown), exercise, aliases);
  if (set === null)
    return rows
      .map(r => r.parsed.text)
      .filter(Boolean)
      .join('; ');
  const row = rows.find(r => set >= r.before && set < r.before + r.count);
  return row?.parsed.sets.get(set - row.before) ?? '';
}

/** The Nth logged set of an exercise in a section (same counting and alias matching as updateSetInLog), or null. */
export function setAt(
  markdown: string,
  exercise: string,
  index: number,
  aliases?: Aliases,
  name: SetSection = 'Actual',
): LogSet | null {
  const sets = section(markdown.replace(/\r\n?/g, '\n'), name)
    .split('\n')
    .flatMap(l => {
      const m = l.match(LINE);
      return m && sameExercise(m[1] ?? '', exercise, aliases) ? parseSets(m[2] ?? '') : [];
    });
  return sets[index] ?? null;
}

/**
 * Put another session's plan on a day that has no logged sets yet ("Do a different session", a one-off, the
 * wizard's first day). Only the `session:` line and the `## Plan` section change; everything else on the day is
 * kept as it was: `## Cardio` (a morning ride before an evening lift), `## Notes`, `status:` and any other front
 * matter. `plan` is a whole day as `planText` writes it. A day with no front matter gets the plan's.
 */
export function swapPlan(markdown: string, plan: string): string {
  const lines = toLines(markdown);
  const next = toLines(plan);
  const session = next.find(l => /^session:/.test(l));
  const planStart = next.findIndex(l => /^## Plan\s*$/.test(l));
  const planEnd = planStart === -1 ? -1 : next.findIndex((l, i) => i > planStart && /^## /.test(l));
  const planLines = planStart === -1 ? [] : next.slice(planStart, planEnd === -1 ? next.length : planEnd);
  while (planLines.length && !planLines.at(-1)!.trim()) planLines.pop();

  let close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (close === -1) {
    // No front matter: take the plan's.
    const fm = next[0] === '---' ? next.slice(0, next.indexOf('---', 1) + 1) : [];
    lines.unshift(...fm, ...(fm.length && lines.length ? [''] : []));
    close = fm.length - 1;
  } else if (session) {
    const at = lines.findIndex((l, i) => i > 0 && i < close && /^session:/.test(l));
    if (at === -1) lines.splice(close++, 0, session);
    else lines[at] = session;
  }

  const head = lines.findIndex(l => /^## Plan\s*$/.test(l));
  if (head !== -1) {
    let end = lines.findIndex((l, i) => i > head && /^## /.test(l));
    if (end === -1) end = lines.length;
    const blank = end < lines.length ? [''] : [];
    lines.splice(head, end - head, ...planLines, ...blank);
  } else if (planLines.length) {
    // The coach's order: Plan comes first, right after the front matter.
    const first = lines.findIndex((l, i) => i > close && /^## /.test(l));
    const at = first === -1 ? lines.length : first;
    const before = at > 0 && lines[at - 1]?.trim() ? [''] : [];
    lines.splice(at, 0, ...before, ...planLines, ...(first === -1 ? [] : ['']));
  }
  return fromLines(lines, markdown);
}

/** A day's front-matter `date:` changed to `date` (added when the file has none). Everything else stays as written. */
export function setPlanDate(markdown: string, date: string): string {
  const lines = toLines(markdown);
  const close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (close === -1) return fromLines(['---', `date: ${date}`, '---', '', ...lines], markdown);
  const at = lines.findIndex((l, i) => i > 0 && i < close && /^date:/.test(l));
  if (at === -1) lines.splice(1, 0, `date: ${date}`);
  else lines[at] = `date: ${date}`;
  return fromLines(lines, markdown);
}

/** A day without its `## Plan` section. Cardio left on the day makes it `done` and `session: Cardio`, notes alone make it `skipped`. */
export function removePlanFromLog(markdown: string): string {
  const lines = toLines(markdown);
  const head = lines.findIndex(l => /^## Plan\s*$/.test(l));
  if (head === -1) return markdown;
  let end = lines.findIndex((l, i) => i > head && /^## /.test(l));
  if (end === -1) end = lines.length;
  lines.splice(head, end - head);
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  // The coach rejects `planned` with no plan: cardio counts as a done day, notes alone as a skipped one.
  if (hasContent(markdown, 'Cardio')) {
    setStatus(lines, ['planned'], 'done');
    // A day with activities only is `session: Cardio` (CONTRACT.md), not the name of the plan taken off it.
    if (!hasContent(markdown, 'Actual')) setSession(lines, 'Cardio');
  } else setStatus(lines, ['planned'], 'skipped');
  return fromLines(lines, markdown);
}

/** A day has warm-ups, cardio or notes written on it, which belong to that date. */
export const holdsDay = (markdown: string): boolean =>
  hasWarmupSets(markdown) || hasContent(markdown, 'Cardio') || hasContent(markdown, 'Notes');

/** A day has a `## Plan` with a line in it. */
export const hasPlan = (markdown: string): boolean => hasContent(markdown, 'Plan');
