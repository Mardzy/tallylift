// Checks the GitHub sync runs on coach data before it accepts a merge or pushes a file. Each returns a reason
// (shown to the person) when the file should be held back instead, or null when it is fine.
// From the storage deep dive: a merge must never count an exercise twice, a damaged file must never be pushed,
// and a day created on both the phone and GitHub is combined by its structure, not by asking.
import { field, hasWarmupSets, parseLog, section } from '../parse-log.ts';
import { parseProfile, profileBlocks } from '../profile.ts';
import type { ParsedLog } from '../types.ts';

export const isLogPath = (path: string): boolean => /^athletes\/[^/]+\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(path);

const lf = (text: string) => text.replace(/\r\n?/g, '\n');
const STATUSES = ['planned', 'done', 'skipped'];
/** One set as the coach writes it (load x reps, optional count and RPE), with the app's tolerated spellings. */
const SET =
  /^(\d+(?:[.,]\d+)?|BW(?:\s*[+-]\s*\d+(?:[.,]\d+)?)?)\s*[xXхХ×*]\s*(\d+\+?|amrap|max)(?:\s*[xXхХ×*]\s*\d+)?(?:\s*@\s*\d{1,2}(?:[.,]5)?)?$/i;
const NOTE = /\s+(?:—|–|--?)\s+/;
const MISS = /\((?:срыв|miss)\s*:[^)]*\)\s*$/i;

const totalSets = (log: ParsedLog) => log.actual.reduce((n, l) => n + l.sets.length, 0);
const linesOf = (log: ParsedLog, exercise: string) =>
  log.actual.filter(l => l.exercise.toLowerCase() === exercise.toLowerCase());
const setsOf = (log: ParsedLog, exercise: string) => linesOf(log, exercise).reduce((n, l) => n + l.sets.length, 0);
const warmupsOf = (log: ParsedLog, exercise: string) =>
  (log.warmup ?? [])
    .filter(l => l.exercise.toLowerCase() === exercise.toLowerCase())
    .reduce((n, l) => n + l.sets.length, 0);
const hasCardio = (md: string) => /^-\s*\S/m.test(section(lf(md), 'Cardio'));

/** Why a file must not be pushed as it is: empty, cut short, or not readable by the coach. Null when it looks whole. */
export function damage(path: string, text: string): string | null {
  if (!text.trim()) return 'The file is empty.';
  if (path.endsWith('.json')) {
    try {
      JSON.parse(text);
      return null;
    } catch {
      return "The file isn't valid JSON (it may have been cut short).";
    }
  }
  if (!isLogPath(path)) return null;
  const md = lf(text);
  if (md.startsWith('---\n') && !/\n---[ \t]*(\n|$)/.test(md.slice(3)))
    return "The day's header isn't closed (the file may have been cut short).";
  const status = field(md, 'status')?.replace(/^["']|["']$/g, '');
  if (status !== undefined && !STATUSES.includes(status))
    return `The day's status "${status}" isn't one the coach reads.`;
  for (const line of section(md, 'Actual').split('\n')) {
    const m = /^-\s*([^:]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const sets = (m[2] ?? '').split(NOTE)[0]!.replace(MISS, '').trim();
    const bad = sets
      .split(',')
      .map(s => s.trim())
      .find(s => !SET.test(s));
    if (bad !== undefined)
      return `"${line.trim()}" has a set that can't be read${bad ? ` ("${bad}")` : ''}; the file may have been cut short.`;
  }
  return null;
}

/** Why a change to a finished day must not be pushed without asking: it removes logged sets. */
export function lostSets(path: string, before: string, after: string): string | null {
  if (!isLogPath(path)) return null;
  const was = parseLog(before);
  if (was.status !== 'done') return null;
  const lost = totalSets(was) - totalSets(parseLog(after));
  return lost > 0 ? `This change removes ${lost} logged set${lost === 1 ? '' : 's'} from a finished day.` : null;
}

const isProfilePath = (path: string): boolean => /^athletes\/[^/]+\/profile\.md$/.test(path);

/** How many rows share a date with an earlier one. */
const repeated = (rows: { date: string }[]): number => rows.length - new Set(rows.map(r => r.date)).size;

/** Two devices adding a row for one date merge cleanly as lines, but a date has one bodyweight and one set of measurements (#919). */
function twoRowsADay(mine: string, theirs: string, merged: string): string | null {
  // A profile with no app block yet gets one from each device, and only the first of two blocks is ever read.
  if (profileBlocks(merged) > Math.max(profileBlocks(mine), profileBlocks(theirs)))
    return 'Combining the two copies would leave two app blocks in the profile, and only one would be read.';
  const [m, t, out] = [parseProfile(mine), parseProfile(theirs), parseProfile(merged)];
  for (const [part, name] of [
    ['weights', 'bodyweights'],
    ['measurements', 'measurement rows'],
  ] as const) {
    if (repeated(out[part]) > Math.max(repeated(m[part]), repeated(t[part])))
      return `Combining the two copies would leave two ${name} on one date.`;
  }
  return null;
}

/** Why a merged file can't be trusted: an exercise logged twice, a finished day with nothing in it, or a date weighed twice. */
export function mergeProblem(path: string, mine: string, theirs: string, merged: string): string | null {
  if (isProfilePath(path)) return twoRowsADay(mine, theirs, merged);
  if (!isLogPath(path)) return null;
  const [m, t, out] = [parseLog(mine), parseLog(theirs), parseLog(merged)];
  for (const { exercise } of out.actual) {
    if (linesOf(out, exercise).length > Math.max(linesOf(m, exercise).length, linesOf(t, exercise).length))
      return `Combining the two copies would log ${exercise} on two lines.`;
    if (setsOf(out, exercise) > Math.max(setsOf(m, exercise), setsOf(t, exercise)))
      return `Combining the two copies would count ${exercise} sets twice.`;
  }
  for (const { exercise } of out.warmup ?? []) {
    if (warmupsOf(out, exercise) > Math.max(warmupsOf(m, exercise), warmupsOf(t, exercise)))
      return `Combining the two copies would count ${exercise} warm-up sets twice.`;
  }
  if (out.status === 'done' && !totalSets(out) && !hasCardio(merged))
    return 'Combining the two copies would leave a finished day with nothing logged.';
  return null;
}

/** Replace (or add) a `## Name` section's body. */
function withSection(md: string, name: string, body: string): string {
  const head = new RegExp(`^## ${name}[ \\t]*$`, 'm');
  const block = `## ${name}\n${body.replace(/^\n+/, '').replace(/\n*$/, '\n')}`;
  const at = md.search(head);
  if (at >= 0) {
    const rest = md.slice(at).split('\n').slice(1).join('\n');
    const next = rest.search(/^## /m);
    return md.slice(0, at) + block + (next >= 0 ? `\n${rest.slice(next)}` : '');
  }
  const notes = md.search(/^## Notes[ \t]*$/m);
  if (notes >= 0) return `${md.slice(0, notes)}${block}\n${md.slice(notes)}`;
  return `${md.replace(/\n*$/, '\n')}\n${block}`;
}

function withStatus(md: string, status: string): string {
  if (/^status:.*$/m.test(md)) return md.replace(/^status:.*$/m, `status: ${status}`);
  if (md.startsWith('---\n')) return md.replace(/\n---[ \t]*(\n|$)/, `\nstatus: ${status}\n---$1`);
  return md;
}

/**
 * A day file created both here and on GitHub (no common version to merge from), combined by structure:
 * a plan with no sets here gives way to GitHub's file; sets logged here go onto a plan written on GitHub.
 * Null when both have sets (or this device's copy has cardio or notes GitHub's lacks): the person picks.
 */
export function combineNewDay(path: string, mine: string, theirs: string): string | null {
  if (!isLogPath(path)) return null;
  const [m, t] = [parseLog(mine), parseLog(theirs)];
  if (!totalSets(m) && !hasCardio(mine) && !section(lf(mine), 'Notes').trim() && !hasWarmupSets(mine)) {
    // A plan here gives way to GitHub's file, but not to a cardio-only day: that would drop the plan for no reason.
    const planHere = section(lf(mine), 'Plan').trim();
    return planHere && hasCardio(theirs) && !section(lf(theirs), 'Plan').trim() ? null : theirs;
  }
  if (totalSets(t)) return null;
  // Warm-up sets logged here that GitHub's copy lacks or has differently: the person picks, as with activities below.
  if (hasWarmupSets(mine) && section(lf(mine), 'Warmup').trim() !== section(lf(theirs), 'Warmup').trim()) return null;
  for (const name of ['Cardio', 'Notes'])
    if (section(lf(mine), name).trim() && !section(lf(theirs), name).trim()) return null;
  // Activities on both sides: the person picks, rather than one side's lines being dropped.
  if (
    hasCardio(mine) &&
    hasCardio(theirs) &&
    section(lf(mine), 'Cardio').trim() !== section(lf(theirs), 'Cardio').trim()
  )
    return null;
  const actual = section(lf(mine), 'Actual')
    .split('\n')
    .filter(line => /^-\s*[^:]+:/.test(line))
    .join('\n');
  if (!actual) {
    // Nothing of ours to add (no sets): the same activities on both sides are one copy, anything else the person picks.
    const same = section(lf(mine), 'Cardio').trim() === section(lf(theirs), 'Cardio').trim();
    return hasCardio(mine) && same ? theirs : null;
  }
  const merged = withStatus(withSection(lf(theirs), 'Actual', actual), 'done');
  // GitHub's day is cardio only (`session: Cardio`) and sets were lifted here: the day is the session lifted, so the
  // rotation records it (an activity never moves the rotation, #572).
  const cardioOnly = hasCardio(theirs) && !section(lf(theirs), 'Plan').trim();
  return cardioOnly && m.session !== t.session ? withSession(merged, m.session) : merged;
}

function withSession(md: string, session: string): string {
  return /^session:.*$/m.test(md) ? md.replace(/^session:.*$/m, `session: ${session}`) : md;
}
