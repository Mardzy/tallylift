// What a session edit or a rotation change would do, for the AI coach's cards (#179): the session or rotation as the
// file holds it now (`sessionDetail`, `rotationDetail`, taken when the card appears and again when Apply is tapped)
// and the lines that differ (`diffSession`). Pure data and codes, never sentences (Code rule 3).
//
// `upsert_session` replaces a session's exercises with the ones it is given, in the way lib/commands/splits.ts's
// `toSections` does: a slot whose exercise and sets say what the old slot says keeps the old text as it was written,
// and everything else is written from the call, so a slot's RPE and notes go unless the call repeats them, and sets
// text the call can't express ("5+", "AMRAP") is replaced by "sets x reps". The diff shows exactly that.
import { nextUp } from '../active.ts';
import type { Logs } from '../types.ts';
import type { Program } from '../program.ts';

/** One exercise of a session, as the file has it. */
export interface SlotView {
  exercise: string;
  /** Free text, e.g. "3 x 6–10", "5+" or "3 x AMRAP". */
  sets: string;
  rpe: string;
  notes: string;
  /** The named part of the session ("" for none). */
  section: string;
}

/** The session an edit would change, as the file has it; null for a new session. */
export interface SessionDetail {
  kind: 'session';
  /** The exercises the call names, by the name as typed (lower case) to the name the command resolves it to. */
  resolved: Record<string, string>;
  /** The exercises of the call that match more than one exercise, by the name as typed (lower case). */
  ambiguous: string[];
  /** Another session already has the name the call gives: Apply would fail `already_exists`. */
  nameTaken: boolean;
  before: { name: string; description: string; slots: SlotView[]; inRotation: boolean } | null;
}

/** The rotation as the file has it and as the call would leave it, with the session up next either way. */
export interface RotationDetail {
  kind: 'rotation';
  before: string[];
  after: string[];
  nextBefore: string | null;
  nextAfter: string | null;
  /** Names in the call that no session of the split has: Apply would fail `not_found`. */
  unknown: string[];
}

export type StructureDetail = SessionDetail | RotationDetail;

const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const str = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
const key = (x: string) => x.trim().toLowerCase();
/** Sets text in one spelling, so "3 x 6-10" and "3 x 6–10" compare equal (as the command compares them). */
const sameSets = (text: string) =>
  text
    .replace(/\s+/g, '')
    .replace(/[-‐‑–—]/g, '–')
    .toLowerCase();

/** The reps range as program.md writes it: "8" or "8–12". */
const repsText = (reps: { min: number; max: number }) =>
  reps.min === reps.max ? String(reps.min) : `${reps.min}–${reps.max}`;

/** The session the edit's `session` names, if there is one; null when the call adds a session or names none. */
function target(program: Program, input: Record<string, unknown>) {
  const query = str(input.session);
  return query === '' ? null : (program.sessions.find(s => key(s.name) === key(query)) ?? null);
}

/**
 * The session `input` (an `upsert_session` call) would change, read from `program`. `resolved` is each exercise name
 * of the call as the command resolves it (an id or alias becomes the name the file uses); a name it can't resolve is
 * left out.
 */
export function sessionDetail(
  program: Program,
  input: unknown,
  resolved: Record<string, string> = {},
  ambiguous: string[] = [],
): SessionDetail {
  const call = obj(input);
  const session = target(program, call);
  const name = str(call.name);
  const base = {
    kind: 'session' as const,
    resolved,
    ambiguous,
    nameTaken: name !== '' && program.sessions.some(s => s !== session && key(s.name) === key(name)),
  };
  if (!session) return { ...base, before: null };
  return {
    ...base,
    before: {
      name: session.name,
      description: session.description,
      slots: session.sections.flatMap(section =>
        section.slots.map(k => ({
          exercise: k.exercise,
          sets: k.sets,
          rpe: k.rpe,
          notes: k.notes,
          section: section.name,
        })),
      ),
      inRotation: program.rotation.some(entry => key(entry) === key(session.name)),
    },
  };
}

/** The rotation `input` (a `set_rotation` call) would set, with the session next up before and after, from `program`. */
export function rotationDetail(program: Program, logs: Logs, input: unknown): RotationDetail {
  const names = arr(obj(input).sessions).map(str);
  // A name resolves the way the command does (exact, any case); one that doesn't stays as typed.
  const after = names.map(name => program.sessions.find(s => key(s.name) === key(name))?.name ?? name);
  return {
    kind: 'rotation',
    before: program.rotation,
    after,
    nextBefore: nextUp(program, logs)?.name ?? null,
    nextAfter: nextUp({ ...program, rotation: after }, logs)?.name ?? null,
    unknown: after.filter(name => !program.sessions.some(s => s.name === name)),
  };
}

/** What differs between a session and its edit. */
export interface SessionDiff {
  /** The session is new. */
  added: boolean;
  renamed: { from: string; to: string } | null;
  description: { from: string; to: string } | null;
  /** The slots the edit takes out, and the slots it puts in. Slots it keeps as they are appear in neither. */
  removed: SlotView[];
  inserted: SlotView[];
  /** The slots that stay come in another order. */
  reordered: boolean;
  /** A removed slot's sets text is more than "3 x 6–10": the edit rewrites it as "sets x reps". */
  rewritesSets: boolean;
  /** The session is renamed and the rotation still names the old name. */
  staleRotation: boolean;
  /** Exercises of the call the command can't find at all, as typed. */
  unknownExercises: string[];
  /** Exercises of the call that match more than one exercise, as typed: Apply would fail `ambiguous`. */
  ambiguousExercises: string[];
  /** Another session already has this name. */
  nameTaken: boolean;
}

const slotKey = (s: SlotView) =>
  [key(s.exercise), sameSets(s.sets), s.rpe.trim(), s.notes.trim(), key(s.section)].join('|');
/** Plain sets text, as the split builder writes it. */
const PLAIN = /^\d+\s*x\s*\d+(?:\s*[–-]\s*\d+)?$/i;

/** The slots the call writes: what the old session had where it says the same, the call's own text elsewhere. */
function slotsAfter(before: SlotView[], input: Record<string, unknown>, resolved: Record<string, string>): SlotView[] {
  return arr(input.exercises)
    .map(obj)
    .map(k => {
      const reps = obj(k.reps);
      const sets = `${Number(k.sets)} x ${repsText({ min: Number(reps.min), max: Number(reps.max) })}`;
      const exercise = resolved[key(str(k.exercise))] ?? str(k.exercise);
      const kept = before.find(o => key(o.exercise) === key(exercise) && sameSets(o.sets) === sameSets(sets));
      return {
        exercise,
        sets: kept?.sets ?? sets,
        rpe: str(k.rpe),
        notes: str(k.notes),
        section: str(k.section),
      };
    });
}

/** The lines an `upsert_session` call would change in the session `detail` was read from. */
export function diffSession(detail: SessionDetail, input: unknown): SessionDiff {
  const call = obj(input);
  const old = detail.before;
  const name = str(call.name);
  const oldSlots = old?.slots ?? [];
  const after = Array.isArray(call.exercises) ? slotsAfter(oldSlots, call, detail.resolved) : oldSlots;

  const free = oldSlots.map((slot, index) => ({ slot, index, taken: false }));
  const matched: number[] = [];
  const inserted: SlotView[] = [];
  for (const slot of after) {
    const hit = free.find(f => !f.taken && slotKey(f.slot) === slotKey(slot));
    if (hit) {
      hit.taken = true;
      matched.push(hit.index);
    } else inserted.push(slot);
  }
  const removed = free.filter(f => !f.taken).map(f => f.slot);
  const description = call.description === undefined ? null : str(call.description);
  const typedExercises = arr(call.exercises).map(k => str(obj(k).exercise));
  return {
    added: old === null,
    renamed: old && name !== '' && name !== old.name ? { from: old.name, to: name } : null,
    description:
      description !== null && description !== (old?.description ?? '')
        ? { from: old?.description ?? '', to: description }
        : null,
    removed,
    inserted,
    reordered: matched.some((index, i) => i > 0 && index < matched[i - 1]!),
    rewritesSets: removed.some(s => !PLAIN.test(s.sets.trim())),
    staleRotation: !!old && name !== '' && key(name) !== key(old.name) && old.inRotation,
    unknownExercises: typedExercises.filter(
      typed => detail.resolved[key(typed)] === undefined && !detail.ambiguous.includes(key(typed)),
    ),
    ambiguousExercises: typedExercises.filter(typed => detail.ambiguous.includes(key(typed))),
    nameTaken: detail.nameTaken,
  };
}
