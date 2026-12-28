import { moveSession, parseProgram, type Program, type ProgramSession, type Slot } from '../../../lib/program';
import { breakAfter, linkedToNext, linkNext, supersetOf, withSuperset } from '../../../lib/superset';
import type { ExerciseNames } from '../../../lib/types';
import { dataKeys } from '../../data/hooks';

/** What the Splits screens read: the active split, the exercise names and the saved splits. */
export interface SplitsData {
  athlete: string;
  program: Program;
  /** The data folder has a program file with content; without it there is no split to show. */
  hasProgram: boolean;
  names: ExerciseNames;
  saved: SavedSplit[];
}

/** Under `data`, so a sync, the window regaining focus and a legacy write all read it again. */
export const splitsKey = dataKeys.splits();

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

/**
 * The session with `slot` put back at place `ki` of the section called `section` ("" for the unnamed one), which was
 * number `si`. A section left empty can be gone once the file is read again, so it is made anew (#922).
 */
export function withSlotAt(
  session: ProgramSession,
  si: number,
  ki: number,
  slot: Slot,
  section: string,
): ProgramSession {
  const sections = copySections(session);
  // By number first: a program can hold two sections with one name.
  let target = sections[si]?.name === section ? sections[si] : sections.find(s => s.name === section);
  if (!target) {
    target = { name: section, slots: [] };
    sections.splice(si, 0, target);
  }
  target.slots.splice(ki, 0, slot);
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

/** Where a slot address points: `new-<section>` adds to a section, `<section>-<index>` edits one slot. */
export type SlotAddress = { si: number; ki: number | null };

/** Reads `new-0` or `1-2`. Anything else is not an address. */
export function parseSlotAddress(address: string): SlotAddress | null {
  const m = /^(new|\d+)-(\d+)$/.exec(address);
  if (!m) return null;
  return m[1] === 'new' ? { si: Number(m[2]), ki: null } : { si: Number(m[1]), ki: Number(m[2]) };
}

/** The slot an address edits, or null for an add. `undefined` when the address points at nothing. */
export function slotAtAddress(session: ProgramSession, at: SlotAddress): Slot | null | undefined {
  if (at.ki === null) return at.si === 0 || session.sections[at.si] ? null : undefined;
  return session.sections[at.si]?.slots[at.ki];
}

/** The session with `slot` saved at the address: replaced in its place, or added at the end of its section. */
export function withSlotSaved(session: ProgramSession, at: SlotAddress, slot: Slot): ProgramSession {
  const sections = session.sections.length ? copySections(session) : [{ name: '', slots: [] as Slot[] }];
  const target = sections[at.si];
  if (!target) return session;
  if (at.ki === null) target.slots.push(slot);
  else target.slots[at.ki] = slot;
  return { ...session, sections };
}

/** Whether the exercise at flat place `n` is in a superset with the one after it (#971). */
export const supersetWithNext = (session: ProgramSession, n: number): boolean =>
  linkedToNext(
    flatSlots(session).map(x => supersetOf(x.slot.notes)),
    n,
  );

/** The session with the exercise at flat place `n` joined with the next one, or split from it: only tags change. */
export function withSupersetWithNext(session: ProgramSession, n: number, on: boolean): ProgramSession {
  if (supersetWithNext(session, n) === on) return session;
  const flat = flatSlots(session);
  const groups = flat.map(x => supersetOf(x.slot.notes));
  const next = on ? linkNext(groups, n) : breakAfter(groups, n);
  const sections = copySections(session);
  flat.forEach(({ si, ki, slot }, i) => {
    if (next[i] !== groups[i]) sections[si]!.slots[ki] = { ...slot, notes: withSuperset(slot.notes, next[i]!) };
  });
  return { ...session, sections };
}
