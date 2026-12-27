// Splits, sessions and rotation (#123): the commands the plan screens and the AI coach both use to change the
// split. Each one writes only through the store's existing methods, with the same pure text functions the screens
// use (lib/program.ts, lib/templates.ts), so it writes byte for byte what the screen does for the same change.
//
// Every session, split and exercise name is looked up, never created on the side: an exact name (any case) or one
// of its aliases resolves; anything else is `not_found` with close candidates, or `ambiguous` when it names two.
import { z } from 'zod';
import {
  moveSession as moveSessionMd,
  NEW_PROGRAM,
  parseProgram,
  setRotation as setRotationMd,
  removeSession,
  setSession,
  setSplitInfo,
  type Program,
  type ProgramSession,
  type Section,
} from '../program.ts';
import type { WritableStore } from '../store/fs-store.ts';
import { planToLog, planToProgram, validatePlan, type Plan, type PlanSession } from '../templates.ts';
import { toKg, type Units } from '../units.ts';
import type { CommandFailure, CommandOutcome, ReadStore } from './define.ts';
import { defineCommand, fail, ok } from './define.ts';

// ---------- Names ----------

/** One thing a name can point at: `value` is what the command uses, `names` every name it answers to. */
export interface NameOption {
  value: string;
  names: string[];
}

/** Candidates a `not_found` lists at most. */
export const MAX_CANDIDATES = 10;

const keyOf = (name: string) => name.trim().toLowerCase();
const unique = (values: string[]) => [...new Set(values)];

/**
 * Look `query` up among `options`. Only an exact name (any case, outer spaces ignored) resolves, so a near miss
 * never picks something on its own: it comes back `not_found` with the options whose names contain it, or with
 * every option when there are few enough to list.
 */
export function resolveName(query: string, options: NameOption[]): CommandOutcome<string> {
  const q = keyOf(query);
  // A blank name (an untitled split, say) never matches anything, and a blank query matches nothing.
  const named = options.map(o => ({ value: o.value, keys: o.names.map(keyOf).filter(k => k !== '') }));
  const exact = unique(named.filter(o => q !== '' && o.keys.includes(q)).map(o => o.value));
  if (exact.length === 1) return ok(exact[0]!);
  if (exact.length > 1) return fail('ambiguous', { candidates: exact });
  const near = unique(
    named.filter(o => q !== '' && o.keys.some(k => k.includes(q) || q.includes(k))).map(o => o.value),
  );
  const all = unique(options.map(o => o.value));
  const candidates = near.length > 0 ? near : all.length <= MAX_CANDIDATES ? all : [];
  return fail('not_found', { candidates: candidates.slice(0, MAX_CANDIDATES) });
}

/** A failure for one item of a list input, with where it is (`issues`) and its candidates. */
const failAt = (path: (string | number)[], failure: CommandFailure): CommandFailure =>
  fail(failure.code, { ...failure.detail, issues: [{ path, code: failure.code }] });

const sessionOptions = (program: Program): NameOption[] =>
  program.sessions.map(s => ({ value: s.name, names: [s.name] }));

/**
 * Every exercise a session may name: the exercise list (catalog and app-made, not archived) by id, display name
 * and alias, then any other name the split or the logs already use. A used name that is also a listed one isn't
 * added twice, so it can't make its own name ambiguous.
 */
export async function exerciseOptions(store: ReadStore, athlete: string, markdown: string): Promise<NameOption[]> {
  const listed = Object.entries(await store.readExerciseNames())
    .filter(([, e]) => !e.archived)
    .map(([id, e]) => ({ value: id, names: [id, e.name, ...(e.aliases ?? [])] }));
  const known = new Set(listed.flatMap(o => o.names.map(keyOf)));
  const inSplit = parseProgram(markdown).sessions.flatMap(s => s.sections.flatMap(x => x.slots.map(k => k.exercise)));
  const inLogs = Object.values(await store.readLogs(athlete)).flatMap(l =>
    [...l.plan, ...l.actual].map(a => a.exercise),
  );
  const used = unique([...inSplit, ...inLogs].filter(n => n.trim() !== '' && !known.has(keyOf(n))));
  return [...listed, ...used.map(n => ({ value: n, names: [n] }))];
}

/** Resolve each item's `exercise`; the first that fails comes back with its path under `at`. */
function resolveExercises<T extends { exercise: string }>(
  items: T[],
  options: NameOption[],
  at: (string | number)[],
): CommandOutcome<T[]> {
  const out: T[] = [];
  for (const [i, item] of items.entries()) {
    const found = resolveName(item.exercise, options);
    if (!found.ok) return failAt([...at, i, 'exercise'], found);
    out.push({ ...item, exercise: found.value });
  }
  return ok(out);
}

// ---------- Shared input ----------

/** A name to look up: blank after trimming is refused as input, so it can never match. */
const NAME_QUERY = z.string().trim().min(1);

/** A session's name: what lib/program.ts's validateSession and the split builder's validatePlan accept. */
const SESSION_NAME = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .regex(/^[^|#→\n\r]+$/);
/** A split's name: the split form refuses an empty name, `|` and line breaks. */
const SPLIT_NAME = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^|\n\r]+$/);
const REPS = z.strictObject({ min: z.number().int().min(1), max: z.number().int().min(1) });
/** Working sets of a slot: the split builder allows 1 to 10. */
const SETS = z.number().int().min(1).max(10);

const SLOT = z.strictObject({
  exercise: NAME_QUERY,
  sets: SETS,
  reps: REPS,
  rpe: z.string().max(20).optional(),
  notes: z.string().max(400).optional(),
  /** A named part of the session ("Warm-up"); slots in a row with the same section are grouped under it. */
  section: z.string().max(50).optional(),
});
type SlotInput = z.output<typeof SLOT>;

/** The reps range as program.md writes it: "8" or "8–12" (an en dash, as the split builder writes). */
const repsText = (reps: { min: number; max: number }) =>
  reps.min === reps.max ? String(reps.min) : `${reps.min}–${reps.max}`;

/** `min` above `max` is refused here (zod's object checks don't reach the tool's JSON schema). */
function checkReps(items: { reps: { min: number; max: number } }[], at: (string | number)[]): CommandFailure | null {
  const bad = items.findIndex(k => k.reps.min > k.reps.max);
  return bad < 0 ? null : fail('invalid_input', { issues: [{ path: [...at, bad, 'reps'], code: 'too_small' }] });
}

/** Sets text in one spelling, so "3 x 6-10" and "3 x 6–10" compare equal. */
const sameSets = (text: string) =>
  text
    .replace(/\s+/g, '')
    .replace(/[-‐‑–—]/g, '–')
    .toLowerCase();

/**
 * Slots as program.md sections: consecutive slots with the same section name share a `####` heading. A slot whose
 * sets and reps say what the old session's slot for that exercise says keeps the old text as it was written.
 */
function toSections(slots: SlotInput[], old: ProgramSession | null): Section[] {
  const oldSets = (old?.sections ?? []).flatMap(x => x.slots).map(k => ({ exercise: k.exercise, sets: k.sets }));
  const sections: Section[] = [];
  for (const k of slots) {
    const name = k.section?.trim() ?? '';
    const sets = `${k.sets} x ${repsText(k.reps)}`;
    const kept = oldSets.find(o => o.exercise === k.exercise && sameSets(o.sets) === sameSets(sets));
    const row = {
      exercise: k.exercise,
      sets: kept?.sets ?? sets,
      rpe: k.rpe?.trim() ?? '',
      notes: k.notes?.trim() ?? '',
    };
    const last = sections.at(-1);
    if (last && last.name === name) last.slots.push(row);
    else sections.push({ name, slots: [row] });
  }
  return sections;
}

const programOf = async (store: WritableStore, athlete: string) => (await store.readProgramMd(athlete)) ?? NEW_PROGRAM;

/** The active split's session called `query`, or why not. */
async function findSession(
  store: WritableStore,
  athlete: string,
  query: string,
): Promise<CommandOutcome<{ markdown: string; program: Program; session: ProgramSession }>> {
  const markdown = await programOf(store, athlete);
  const program = parseProgram(markdown);
  const found = resolveName(query, sessionOptions(program));
  if (!found.ok) return found;
  return ok({ markdown, program, session: program.sessions.find(s => s.name === found.value)! });
}

// ---------- Sessions and rotation ----------

const UPSERT_SESSION = z.strictObject({
  /** The session to change, by name; leave out to add a new session. */
  session: NAME_QUERY.optional(),
  name: SESSION_NAME,
  /** Left out: an edited session keeps its description, a new one has none. */
  description: z.string().max(2000).optional(),
  /** Left out: an edited session keeps its exercises, a new one has none. Given: replaces them all, in order. */
  exercises: z.array(SLOT).optional(),
});

/** The session `input` describes, on top of the one it edits. */
async function nextSession(
  store: WritableStore,
  athlete: string,
  markdown: string,
  input: z.output<typeof UPSERT_SESSION>,
  existing: ProgramSession | null,
): Promise<CommandOutcome<ProgramSession>> {
  let sections = existing?.sections ?? [];
  if (input.exercises) {
    const bad = checkReps(input.exercises, ['exercises']);
    if (bad) return bad;
    const slots = resolveExercises(input.exercises, await exerciseOptions(store, athlete, markdown), ['exercises']);
    if (!slots.ok) return slots;
    sections = toSections(slots.value, existing);
  }
  const description = input.description?.trim() ?? existing?.description ?? '';
  return ok({ ...(existing ?? { sections: [], extra: '' }), name: input.name, description, sections });
}

/**
 * Add a session to the active split, or change one (its name, description or exercises). A rename carries over to
 * the rotation: `inRotation` says whether a renamed session was in it (false when not renamed).
 */
export const upsertSession = defineCommand({
  name: 'upsert_session',
  input: UPSERT_SESSION,
  run: async (store, ctx, input) => {
    let existing: ProgramSession | null = null;
    let markdown = await programOf(store, ctx.athlete);
    if (input.session !== undefined) {
      const found = await findSession(store, ctx.athlete, input.session);
      if (!found.ok) return found;
      ({ session: existing, markdown } = found.value);
    }
    const others = parseProgram(markdown).sessions.filter(s => s.name !== existing?.name);
    if (others.some(s => keyOf(s.name) === keyOf(input.name))) return fail('already_exists');
    const next = await nextSession(store, ctx.athlete, markdown, input, existing);
    if (!next.ok) return next;
    const renamed = existing !== null && existing.name !== next.value.name;
    // Days first, so a failure part way leaves the old name in the split and the rename can be run again.
    if (renamed) await store.renameSessionInLogs(ctx.athlete, existing!.name, next.value.name);
    await store.updateProgram(ctx.athlete, md => setSession(md, existing?.name ?? null, next.value));
    // The rotation follows a rename, as the screen does (`setSession`); say so, so the coach can tell the person.
    const inRotation = renamed && parseProgram(markdown).rotation.includes(existing!.name);
    return ok({ session: next.value.name, added: existing === null, inRotation });
  },
});

/** Remove a session from the active split, and from the rotation too, as the screen does: `inRotation` says if it named it. */
export const deleteSession = defineCommand({
  name: 'delete_session',
  input: z.strictObject({ session: NAME_QUERY }),
  run: async (store, ctx, input) => {
    const found = await findSession(store, ctx.athlete, input.session);
    if (!found.ok) return found;
    const { session, program } = found.value;
    await store.updateProgram(ctx.athlete, md => removeSession(md, session.name));
    return ok({ session: session.name, inRotation: program.rotation.includes(session.name) });
  },
});

/** Move a session one place up (-1) or down (1) in the split's list. At either end nothing changes (`moved` false). */
export const moveSession = defineCommand({
  name: 'move_session',
  input: z.strictObject({ session: NAME_QUERY, delta: z.union([z.literal(-1), z.literal(1)]) }),
  run: async (store, ctx, input) => {
    const found = await findSession(store, ctx.athlete, input.session);
    if (!found.ok) return found;
    const { session, program } = found.value;
    const to = program.sessions.indexOf(session) + input.delta;
    if (to < 0 || to >= program.sessions.length) return ok({ session: session.name, moved: false });
    await store.updateProgram(ctx.athlete, md => moveSessionMd(md, session.name, input.delta));
    return ok({ session: session.name, moved: true });
  },
});

/** Set the order the split's sessions come round in. A session may come round more than once; empty clears it. */
export const setRotation = defineCommand({
  name: 'set_rotation',
  input: z.strictObject({ sessions: z.array(NAME_QUERY) }),
  run: async (store, ctx, input) => {
    const program = parseProgram(await programOf(store, ctx.athlete));
    const rotation: string[] = [];
    for (const [i, name] of input.sessions.entries()) {
      const found = resolveName(name, sessionOptions(program));
      if (!found.ok) return failAt(['sessions', i], found);
      rotation.push(found.value);
    }
    await store.updateProgram(ctx.athlete, md => setRotationMd(md, rotation));
    return ok({ rotation });
  },
});

// ---------- The active split ----------

/** Rename the active split, and change its description (left out: kept). */
export const renameSplit = defineCommand({
  name: 'rename_split',
  input: z.strictObject({ title: SPLIT_NAME, description: z.string().max(2000).optional() }),
  run: async (store, ctx, input) => {
    const markdown = await store.readProgramMd(ctx.athlete);
    if (markdown === null) return fail('not_found');
    const description = input.description ?? parseProgram(markdown).description;
    await store.updateProgram(ctx.athlete, md => setSplitInfo(md, input.title, description));
    return ok({ title: input.title });
  },
});

/** Pause or end the active split: Train stops following it, history is kept. `activate_split` resumes it. */
export const pauseSplit = defineCommand({
  name: 'pause_split',
  input: z.strictObject({ status: z.enum(['paused', 'ended']) }),
  run: async (store, ctx, input) => {
    const markdown = await store.readProgramMd(ctx.athlete);
    if (markdown === null) return fail('not_found');
    if (parseProgram(markdown).status !== input.status) await store.setSplitStatus(ctx.athlete, input.status);
    return ok({ status: input.status });
  },
});

// ---------- Building a split ----------

const CREATE_SLOT = z.strictObject({
  exercise: NAME_QUERY,
  sets: SETS,
  reps: REPS,
  /** Starting load per set in the person's units; 0 for bodyweight. */
  load: z.number(),
});
const CREATE_SESSION = z.strictObject({
  name: SESSION_NAME,
  description: z.string().max(2000).optional(),
  exercises: z.array(CREATE_SLOT).min(1),
});
const CREATE_SPLIT = z.strictObject({
  name: SPLIT_NAME,
  description: z.string().max(2000).optional(),
  /** Session names in the order they come round; each must be one of `sessions`. */
  rotation: z.array(NAME_QUERY).min(1),
  sessions: z.array(CREATE_SESSION).min(1),
});
type CreateSplitInput = z.output<typeof CREATE_SPLIT>;

/** The sessions as a plan: exercises resolved, loads in kg. */
function planSessions(input: CreateSplitInput, options: NameOption[], ctx: { units: Units }) {
  const sessions: PlanSession[] = [];
  for (const [si, s] of input.sessions.entries()) {
    const at = ['sessions', si, 'exercises'];
    const bad = checkReps(s.exercises, at);
    if (bad) return bad;
    const slots = resolveExercises(s.exercises, options, at);
    if (!slots.ok) return slots;
    sessions.push({
      name: s.name,
      description: s.description?.trim() ?? '',
      slots: slots.value.map(k => ({
        exercise: k.exercise,
        sets: k.sets,
        reps: [k.reps.min, k.reps.max] as [number, number],
        kg: toKg(k.load, ctx.units),
      })),
    });
  }
  return ok(sessions);
}

/** The plan `input` describes, or the first thing wrong with it. */
async function buildPlan(store: WritableStore, ctx: { athlete: string; units: Units }, input: CreateSplitInput) {
  const seen = new Set<string>();
  for (const [i, s] of input.sessions.entries()) {
    if (seen.has(keyOf(s.name))) return failAt(['sessions', i, 'name'], fail('already_exists'));
    seen.add(keyOf(s.name));
  }
  const options = await exerciseOptions(store, ctx.athlete, await programOf(store, ctx.athlete));
  const sessions = planSessions(input, options, ctx);
  if (!sessions.ok) return sessions;
  const rotation: string[] = [];
  for (const [i, name] of input.rotation.entries()) {
    const found = resolveName(
      name,
      sessions.value.map(s => ({ value: s.name, names: [s.name] })),
    );
    if (!found.ok) return failAt(['rotation', i], found);
    rotation.push(found.value);
  }
  const plan: Plan = { name: input.name, description: input.description ?? '', rotation, sessions: sessions.value };
  // TODO(#102): validatePlan returns sentences; once it returns codes, pass them on. The schema and the checks above
  // already refuse everything it checks, so this only catches a rule added to it later.
  if (validatePlan(plan).length > 0) return fail('invalid_input', { issues: [{ path: [], code: 'invalid_plan' }] });
  return ok(plan);
}

/**
 * Start a new split, as the split builder does: it becomes the active split (the current one moves to the saved
 * splits), its exercises join the exercise list, and today gets the first session in the rotation, unless a set is
 * already logged today (`today` false).
 */
export const createSplit = defineCommand({
  name: 'create_split',
  input: CREATE_SPLIT,
  run: async (store, ctx, input) => {
    const plan = await buildPlan(store, ctx, input);
    if (!plan.ok) return plan;
    const names = await store.readExerciseNames();
    await store.startSplit(ctx.athlete, planToProgram(plan.value));
    for (const id of unique(plan.value.sessions.flatMap(s => s.slots.map(k => k.exercise)))) {
      const listed = names[id];
      if (listed) await store.saveExercise(id, listed);
    }
    const today = await store.replaceDay(ctx.athlete, ctx.today, planToLog(plan.value, ctx.today));
    return ok({ split: plan.value.name, today });
  },
});

// ---------- Saved splits ----------

/** The file program.md stands for when a split name points at the active split. */
export const ACTIVE_SPLIT = 'program.md';

/** The active split (as ACTIVE_SPLIT) and the saved ones (by file), each by its title or its file name. */
async function splitOptions(store: WritableStore, athlete: string, withActive: boolean): Promise<NameOption[]> {
  const saved = (await store.listSplits(athlete)).map(({ file, text }) => ({
    value: file,
    names: [file, file.replace(/\.md$/, ''), parseProgram(text).title],
  }));
  const active = withActive ? await store.readProgramMd(athlete) : null;
  if (active === null) return saved;
  return [{ value: ACTIVE_SPLIT, names: [ACTIVE_SPLIT, parseProgram(active).title] }, ...saved];
}

const SPLIT_INPUT = z.strictObject({ split: NAME_QUERY });

/**
 * Make a split the active one. A saved split swaps places with the current one (kept in the saved splits, with all
 * its history); naming the paused or ended active split resumes it.
 */
export const activateSplit = defineCommand({
  name: 'activate_split',
  input: SPLIT_INPUT,
  run: async (store, ctx, input) => {
    const found = resolveName(input.split, await splitOptions(store, ctx.athlete, true));
    if (!found.ok) return found;
    if (found.value !== ACTIVE_SPLIT) await store.activateSplit(ctx.athlete, found.value);
    else if (parseProgram((await store.readProgramMd(ctx.athlete))!).status !== 'active')
      await store.setSplitStatus(ctx.athlete, 'active');
    return ok({ split: found.value });
  },
});

/** Copy a saved split (as "<title> copy", paused). Returns the copy's file. */
export const duplicateSplit = defineCommand({
  name: 'duplicate_split',
  input: SPLIT_INPUT,
  run: async (store, ctx, input) => {
    const found = resolveName(input.split, await splitOptions(store, ctx.athlete, false));
    if (!found.ok) return found;
    return ok({ split: found.value, copy: await store.duplicateSplit(ctx.athlete, found.value) });
  },
});

/** Delete a saved split. The active split can't be deleted, and logged history is never touched. */
export const deleteSplit = defineCommand({
  name: 'delete_split',
  input: SPLIT_INPUT,
  run: async (store, ctx, input) => {
    const found = resolveName(input.split, await splitOptions(store, ctx.athlete, false));
    if (!found.ok) return found;
    await store.deleteSplit(ctx.athlete, found.value);
    return ok({ split: found.value });
  },
});

export const SPLIT_COMMANDS = [
  upsertSession,
  deleteSession,
  moveSession,
  setRotation,
  renameSplit,
  createSplit,
  activateSplit,
  duplicateSplit,
  pauseSplit,
  deleteSplit,
] as const;
