import { moveSession, parseProgram, type Program, type ProgramSession, type Slot } from '../../../lib/program';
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

/** Where a slot sits: its section and its place in it. */
export interface SlotAt {
  si: number;
  ki: number;
  slot: Slot;
}

/** A session is one ordered list. Headings already in the file are kept, but not shown. */
export const flatSlots = (session: ProgramSession): SlotAt[] =>
  session.sections.flatMap((section, si) => section.slots.map((slot, ki) => ({ si, ki, slot })));

const copySections = (session: ProgramSession) => session.sections.map(x => ({ ...x, slots: [...x.slots] }));

/** The session with the slot at flat place `n` swapped with its neighbour `by`. */
export function swapSlots(session: ProgramSession, n: number, by: -1 | 1): ProgramSession {
  const flat = flatSlots(session);
  const a = flat[n];
  const b = flat[n + by];
  if (!a || !b) return session;
  const sections = copySections(session);
  sections[a.si]!.slots[a.ki] = b.slot;
  sections[b.si]!.slots[b.ki] = a.slot;
  return { ...session, sections };
}

/** The session without the slot at section `si`, place `ki`. */
export function withoutSlot(session: ProgramSession, si: number, ki: number): ProgramSession {
  const sections = copySections(session);
  sections[si]?.slots.splice(ki, 1);
  return { ...session, sections };
}

/** The session with `slot` put back at section `si`, place `ki`. */
export function withSlotAt(session: ProgramSession, si: number, ki: number, slot: Slot): ProgramSession {
  const sections = copySections(session);
  sections[si]?.slots.splice(ki, 0, slot);
  return { ...session, sections };
}

/** `Name copy`, or `Name copy 2` and up, whichever no session has taken yet (case ignored). */
export function copyName(name: string, taken: readonly string[]): string {
  const used = taken.map(t => t.toLowerCase());
  let out = `${name} copy`;
  for (let i = 2; used.includes(out.toLowerCase()); i++) out = `${name} copy ${i}`;
  return out;
}

/** The parts of a slot's second line: sets and reps, RPE, notes, each only when set. */
export const slotParts = (slot: Slot): { sets: string; rpe: string; notes: string } => ({
  sets: slot.sets.trim(),
  rpe: slot.rpe.trim(),
  notes: slot.notes.trim(),
});

/** The first line of a text, for a row that has room for one. */
export const firstLine = (text: string): string => text.split('\n')[0] ?? '';

/** A stable key per slot, `exercise#occurrence`, so a row keeps its identity (and its focus) when it moves. */
export function slotKeys(slots: readonly { slot: Slot }[]): string[] {
  const seen = new Map<string, number>();
  return slots.map(({ slot }) => {
    const count = (seen.get(slot.exercise) ?? 0) + 1;
    seen.set(slot.exercise, count);
    return `${slot.exercise}#${count}`;
  });
}
