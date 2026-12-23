import { moveSession, parseProgram, type Program, type ProgramSession } from '../../../lib/program';
import type { ExerciseNames } from '../../../lib/types';

/** What the Splits screens read: the active split, the exercise names and the saved splits. */
export interface SplitsData {
  athlete: string;
  program: Program;
  names: ExerciseNames;
  saved: SavedSplit[];
}

/** Under `data`, so a sync, the window regaining focus and a legacy write all read it again. */
export const splitsKey = ['data', 'splits'] as const;

/** One saved split: its file and what it holds. */
export interface SavedSplit {
  file: string;
  program: Program;
}

/** How many exercises a session holds, across its sections. */
export const exerciseCount = (session: ProgramSession): number =>
  session.sections.reduce((n, section) => n + section.slots.length, 0);

/** The names of a session's exercises in order, as the library knows them. */
export function exerciseLine(session: ProgramSession, names: ExerciseNames): string {
  return session.sections
    .flatMap(section => section.slots)
    .map(slot => names[slot.exercise]?.name ?? slot.exercise)
    .join(' · ');
}

/** The rotation as one chain, or an empty string when none is set. */
export const rotationChain = (rotation: readonly string[]): string => rotation.join(' → ');

/** Parses each saved split file. */
export const toSaved = (files: readonly { file: string; text: string }[]): SavedSplit[] =>
  files.map(({ file, text }) => ({ file, program: parseProgram(text) }));

/** A saved split's name: its title, else its file. */
export const savedName = (saved: SavedSplit): string => saved.program.title || saved.file;

/** The list with one item moved one place, or the same list at either end. */
export function moved<T>(list: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  const out = [...list];
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return out;
  [out[index], out[to]] = [out[to] as T, out[index] as T];
  return out;
}

export const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((x, i) => x === b[i]);

/** program.md with its sessions put in `order`, by moving them one place at a time. Names not found stay where they are. */
export function applySessionOrder(markdown: string, order: readonly string[]): string {
  let md = markdown;
  order.forEach((name, target) => {
    const now = parseProgram(md).sessions.findIndex(s => s.name === name);
    for (let at = now; now >= 0 && at > target; at--) md = moveSession(md, name, -1);
  });
  return md;
}
