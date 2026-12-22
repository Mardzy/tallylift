// Pure helpers for Log a workout: the rows being built, what is wrong with them, and the session they make.
import type { ProgramSession } from '../../../lib/program';
import { formatReps, parseReps } from '../../../lib/templates';

export interface WorkoutRow {
  exercise: string;
  /** 1 to 10. */
  sets: number;
  /** Typed: "8" or "8-12". */
  reps: string;
}

export const MIN_SETS = 1;
export const MAX_SETS = 10;
export const DEFAULT_SETS = 3;
export const DEFAULT_REPS = '8-12';

/** What is wrong with the form. Codes, not sentences: the strings turn them into text. */
export type WorkoutProblem =
  { code: 'name' } | { code: 'noExercises' } | { code: 'sets'; row: number } | { code: 'reps'; row: number };

const SETS = /(\d+)\s*[x×]\s*(\d+)(?:\s*[–-]\s*(\d+))?/i;

/** The rows of a copy of a session: each slot's "3 x 8-12" read as sets and reps. */
export function rowsFromSession(session: ProgramSession): WorkoutRow[] {
  return session.sections
    .flatMap(s => s.slots)
    .map(slot => {
      const m = slot.sets.match(SETS);
      return {
        exercise: slot.exercise,
        sets: m ? Number(m[1]) : DEFAULT_SETS,
        reps: m ? (m[3] ? `${m[2]}-${m[3]}` : m[2]!) : DEFAULT_REPS,
      };
    });
}

/** Everything wrong with the name and rows, in the order the form shows them. */
export function workoutProblems(name: string, rows: readonly WorkoutRow[]): WorkoutProblem[] {
  const problems: WorkoutProblem[] = [];
  if (!name.trim() || /[|#\n]/.test(name)) problems.push({ code: 'name' });
  if (!rows.length) problems.push({ code: 'noExercises' });
  rows.forEach((r, i) => {
    if (!Number.isInteger(r.sets) || r.sets < MIN_SETS || r.sets > MAX_SETS)
      problems.push({ code: 'sets', row: i + 1 });
    if (!parseReps(r.reps)) problems.push({ code: 'reps', row: i + 1 });
  });
  return problems;
}

/** The session the rows make, with one section and a "3 x 8-12" line per exercise. */
export function workoutSession(name: string, rows: readonly WorkoutRow[]): ProgramSession {
  return {
    name: name.trim(),
    description: '',
    extra: '',
    sections: [
      {
        name: '',
        slots: rows.map(r => ({
          exercise: r.exercise,
          sets: `${r.sets} x ${formatReps(parseReps(r.reps)!)}`,
          rpe: '',
          notes: '',
        })),
      },
    ],
  };
}

/** A row moved one place up (-1) or down (1); the same rows when it is already at the end. */
export function moveRow<T>(rows: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (to < 0 || to >= rows.length) return [...rows];
  const next = [...rows];
  [next[index], next[to]] = [next[to]!, next[index]!];
  return next;
}
