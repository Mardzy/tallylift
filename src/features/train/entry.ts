// Pure helpers for one exercise's entry: what to prefill, when it is done, what the store gets.
// Moved from src/Workout.tsx word for word where they were pure (#198).
import type { SessionRow } from '../../../lib/types';
import { storeLoad, type Units } from '../../../lib/units';

const SEPARATOR = ' × ';

/** "62.5 × 8" -> ["62.5", "8"]. */
export const splitSet = (text: string | undefined): string[] => (text ?? '').split(SEPARATOR);

/** The leading whole number of "8" or "8+". */
export const digits = (text: string | undefined): string => text?.match(/^\d+/)?.[0] ?? '';

/** A logged set as the page shows it ("62.5 × 8"), for the store to check it is still the set at that number. */
export function shownSet(did: string | undefined): { load: string; reps: string } | undefined {
  if (!did) return undefined;
  const [load = '', reps = ''] = splitSet(did);
  return { load, reps };
}

/** Start values for set `i`: the logged set when editing, else today's target, else the set before or last time. */
export function prefill(row: SessionRow, i: number): { load: string; reps: string } {
  const logged = row.did?.[i];
  if (logged) return { load: splitSet(logged)[0] ?? '', reps: digits(splitSet(logged)[1]) };
  const goal = row.goals[i];
  const before = splitSet(row.did?.[i - 1]);
  const last = splitSet(row.previous[i]);
  return {
    load: goal?.load || before[0] || last[0] || '',
    reps: digits(goal?.reps) || digits(before[1]) || digits(last[1]),
  };
}

/** Every goal logged, or marked done by hand. */
export const isDone = (row: SessionRow, manual: readonly string[]): boolean =>
  manual.includes(row.id) || (row.did?.length ?? 0) >= row.goals.length;

/** "bw - 5" -> "BW-5", "62,5" -> "62.5": the form accepts spaces, lower case and a decimal comma; the log format doesn't. */
export const normLoad = (load: string): string =>
  load
    .replace(/\s+/g, '')
    .replace(/^bw/i, 'BW')
    .replace(/(\d),(\d)/g, '$1.$2');

/** A weight like 62.5 or BW+10. */
export const isValidLoad = (load: string): boolean =>
  /^(BW(\s*[+-]\s*\d+([.,]\d+)?)?|\d+([.,]\d+)?)$/i.test(load.trim());

/** Whole reps, 1 or more: the log format has no set of 0 reps. */
export const isValidReps = (reps: string): boolean => /^\d+$/.test(reps.trim()) && Number(reps.trim()) >= 1;

/** Reps typed as a whole number but 0, which gets its own plain message. */
export const isZeroReps = (reps: string): boolean => /^\d+$/.test(reps.trim()) && Number(reps.trim()) < 1;

/** A weight like 62.5 or BW+10 and whole reps. */
export const isValidEntry = (load: string, reps: string): boolean => isValidLoad(load) && isValidReps(reps);

/** Whether a typed field is wrong: something is typed and it fails its own check. A field not typed yet is not wrong. */
export const isBadEntry = (load: string, reps: string): boolean =>
  (load.trim() !== '' && !isValidLoad(load)) || (reps.trim() !== '' && !isValidReps(reps));

/**
 * The weight to give the store. An untouched weight goes back as it was in kg: converting the rounded lb value back
 * would turn 62.5 into 62.51.
 */
export function toStoredLoad(typed: string, shown: string, original: string, units: Units): string {
  return typed === shown && original ? original : storeLoad(normLoad(typed), units);
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * The typed value plus `delta`, never below 0, to two decimals: "62,5" + 2.5 -> "65". A bodyweight load steps its
 * offset: "BW+10" + 2.5 -> "BW+12.5", "BW-2.5" + 2.5 -> "BW" (an offset of 0 is plain bodyweight).
 */
export function bumpValue(value: string, delta: number): string {
  const text = normLoad(value);
  const bw = /^BW(?:([+-])(\d+(?:\.\d+)?))?$/.exec(text);
  if (bw) {
    const offset = round2((bw[2] ? (bw[1] === '-' ? -1 : 1) * Number(bw[2]) : 0) + delta);
    if (offset === 0) return 'BW';
    return `BW${offset > 0 ? '+' : '-'}${Math.abs(offset)}`;
  }
  return String(Math.max(0, round2((parseFloat(text) || 0) + delta)));
}
