// Changing one day's exercises during a workout (#967): swap a planned one for another, or add one. Only that day's
// `## Plan` changes; the split (program.md) and every other line stay as written. Pure.
import { planLine } from './active.ts';
import { fromLines, swapPlan, toLines, type Aliases } from './log-set.ts';
import { applyAliases, parseLog, splitLine } from './parse-log.ts';
import { setReps } from './set-scheme.ts';
import { linkNext, supersetOf, unlink, withSuperset } from './superset.ts';
import type { Logs } from './types.ts';

export interface PlanExerciseEdit {
  /** The planned exercise to take off the day, or null to only add one. */
  from: string | null;
  /** The exercise to put there. */
  to: string;
  /** Earlier days, for the new exercise's weights. */
  logs: Logs;
}

/** Why nothing was changed: `has_sets` the one to swap has a set, `exists` the new one is already on the day. */
export type PlanEditRefusal = 'no_plan' | 'has_sets' | 'exists';

export type PlanEditResult = { text: string } | { refused: PlanEditRefusal };

const LINE = /^-\s*([^:]+):/;

/** Where the lines of `## Plan` start and end, or null. */
function planRange(lines: string[]): [number, number] | null {
  const head = lines.findIndex(l => /^## Plan\s*$/.test(l));
  if (head === -1) return null;
  const end = lines.findIndex((l, i) => i > head && /^## /.test(l));
  return [head + 1, end === -1 ? lines.length : end];
}

/** The day's text with the exercise added after the plan's last line. A day with no plan gets one. */
function add(markdown: string, line: string): string {
  const lines = toLines(markdown);
  const range = planRange(lines);
  if (!range) return swapPlan(markdown, `## Plan\n${line}\n`);
  let last = range[1];
  while (last > range[0] && !lines[last - 1]!.trim()) last--;
  lines.splice(last, 0, line);
  return fromLines(lines, markdown);
}

/** The day's text with every plan line of `from` (under its name or an alias) replaced by one line, where the first was. */
function replace(markdown: string, from: string, line: string, aliases: Aliases): string | null {
  const lines = toLines(markdown);
  const range = planRange(lines);
  if (!range) return null;
  const isFrom = (l: string) => {
    const name = l.match(LINE)?.[1]?.trim();
    return !!name && (aliases.get(name.toLowerCase()) ?? name).toLowerCase() === from.toLowerCase();
  };
  const found = lines.flatMap((l, i) => (i >= range[0] && i < range[1] && isFrom(l) ? [i] : []));
  if (!found.length) return null;
  for (const i of found.slice(1).reverse()) lines.splice(i, 1);
  lines[found[0]!] = line;
  return fromLines(lines, markdown);
}

/**
 * Swap or add an exercise on one day. A swap keeps the reps planned for the old exercise; an added one gets three sets
 * of 8-12. Weights come from the last time the new exercise was done.
 */
export function editDayPlan(markdown: string, { from, to, logs }: PlanExerciseEdit, aliases: Aliases): PlanEditResult {
  const day = applyAliases(parseLog(markdown), new Map(aliases));
  if ([...day.plan, ...day.actual].some(l => l.exercise === to)) return { refused: 'exists' };
  if (from === null) return { text: add(markdown, planLine(to, setReps(''), logs)) };
  if (day.actual.some(l => l.exercise === from && l.sets.length)) return { refused: 'has_sets' };
  const reps = day.plan.filter(l => l.exercise === from).flatMap(l => l.sets.map(s => s.reps));
  // The new exercise takes the old one's place in its superset.
  const tag =
    day.plan
      .filter(l => l.exercise === from)
      .map(l => supersetOf(l.note))
      .find(Boolean) ?? null;
  const text = replace(markdown, from, planLine(to, reps.length ? reps : setReps(''), logs, tag), aliases);
  return text === null ? { refused: 'no_plan' } : { text };
}

/** A plan line with its note's superset tag set to `letter` (null takes it off); sets and the rest of the note stay. */
function tagLine(line: string, letter: string | null): string {
  const colon = line.indexOf(':');
  const { sets, miss, note } = splitLine(line.slice(colon + 1).trimStart());
  const text = withSuperset(note.replace(/^\s*(?:—|–|--?)\s+/, ''), letter);
  return `${line.slice(0, colon)}: ${sets.trimEnd()}${miss ? ` ${miss}` : ''}${text ? ` — ${text}` : ''}`;
}

/** What "Superset with next" (`link`) and "Remove from superset" (`unlink`) do to one exercise. */
export type SupersetChange = 'link' | 'unlink';

/**
 * Join an exercise with the next one of the day's plan, or take it out of its superset. Only the tags of `## Plan`
 * lines change. The text is returned unchanged when the exercise is not planned or there is nothing to do.
 */
export function editDaySuperset(markdown: string, exercise: string, change: SupersetChange, aliases: Aliases): string {
  const day = applyAliases(parseLog(markdown), new Map(aliases));
  const names = [...new Set(day.plan.map(l => l.exercise))];
  const groups = names.map(
    name =>
      day.plan
        .filter(l => l.exercise === name)
        .map(l => supersetOf(l.note))
        .find(Boolean) ?? null,
  );
  const at = names.findIndex(n => n.toLowerCase() === exercise.toLowerCase());
  if (at < 0) return markdown;
  const next = change === 'link' ? linkNext(groups, at) : unlink(groups, at);
  const lines = toLines(markdown);
  const range = planRange(lines);
  if (!range) return markdown;
  let changed = false;
  for (let i = range[0]; i < range[1]; i++) {
    const written = lines[i]!.match(LINE)?.[1]?.trim();
    if (!written) continue;
    const name = (aliases.get(written.toLowerCase()) ?? written).toLowerCase();
    const n = names.findIndex(x => x.toLowerCase() === name);
    if (n < 0 || next[n] === groups[n]) continue;
    lines[i] = tagLine(lines[i]!, next[n]!);
    changed = true;
  }
  return changed ? fromLines(lines, markdown) : markdown;
}
