// Sets and days (#121): log, change and delete sets, start the due session, or do a different one today.
//
// Every command writes through the same store call the Train screen makes, with the same arguments, so a set logged
// in the chat is byte for byte the set the screen would log (parity tests in sets.test.ts). Loads come in the
// person's units and go through `storeLoad` (lib/units.ts), the screens' own conversion.
//
// Names: an exercise or session the person names must already exist. Unknown is `not_found`, more than one match is
// `ambiguous` with the candidates; nothing is created on the side. With no exercise named, a set goes to the first
// exercise in that day's workout with sets left (docs/design/flows/coach.md, "No screen context").
import { z } from 'zod';
import { activeDates, isComplete, planNext, planText } from '../active.ts';
import { plannedExercises } from '../session.ts';
import { parseLog } from '../parse-log.ts';
import { parseProgram, type ProgramSession } from '../program.ts';
import type { WritableStore } from '../store/fs-store.ts';
import type { LogSet, Logs, ParsedLog } from '../types.ts';
import { showLoad, storeLoad, type Units } from '../units.ts';
import { defineCommand, fail, ok, type CommandContext, type CommandFailure } from './define.ts';
import { pullPlanForward } from './early-plan.ts';

const logPath = (athlete: string, date: string) => `athletes/${athlete}/log/${date}.md`;
const key = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * One name against the known ones. An exact match (any spelling in `aliases`) wins; else every known name that
 * contains the words typed ("pulldown" finds "Underhand Lat Pulldown"). `prefer` breaks a tie in favour of the one
 * name it holds (today's workout), so "curl" means the curl being done today.
 */
export function resolveName(
  typed: string,
  known: Map<string, string>,
  prefer: string[] = [],
): { ok: true; name: string } | CommandFailure {
  const exact = known.get(key(typed));
  if (exact) return { ok: true, name: exact };
  const words = key(typed).split(' ');
  const hits = [...new Set([...known].filter(([k]) => words.every(w => k.includes(w))).map(([, name]) => name))];
  const preferred = hits.filter(h => prefer.includes(h));
  const found = hits.length === 1 ? hits : preferred.length === 1 ? preferred : [];
  if (found[0]) return { ok: true, name: found[0] };
  return hits.length ? fail('ambiguous', { candidates: hits.sort() }) : fail('not_found', { candidates: [] });
}

/** Every exercise the data folder knows, by every spelling: the exercise list, the split and the logs. */
async function knownExercises(store: WritableStore, athlete: string, logs: Logs): Promise<Map<string, string>> {
  const known = new Map<string, string>();
  const add = (spelling: string, name: string) => {
    if (spelling.trim() && !known.has(key(spelling))) known.set(key(spelling), name);
  };
  for (const [id, e] of Object.entries(await store.readExerciseNames())) {
    for (const spelling of [id, e.name, ...(e.aliases ?? [])]) add(spelling, id);
  }
  const program = await store.readProgramMd(athlete);
  for (const s of program ? parseProgram(program).sessions : []) {
    for (const slot of s.sections.flatMap(x => x.slots)) add(slot.exercise, slot.exercise);
  }
  for (const log of Object.values(logs))
    for (const line of [...log.plan, ...log.actual]) add(line.exercise, line.exercise);
  return known;
}

/** An exercise's logged sets on a day, counted the way Train shows them (across lines and aliases). */
const loggedSets = (log: ParsedLog | undefined, exercise: string): LogSet[] =>
  (log?.actual ?? []).filter(a => a.exercise === exercise).flatMap(a => a.sets);

/** The first exercise in the day's workout with planned sets still to log, or null. */
export function firstWithSetsLeft(log: ParsedLog | undefined): string | null {
  const line = log && plannedExercises(log).find(p => loggedSets(log, p.exercise).length < p.sets.length);
  return line?.exercise ?? null;
}

/** The exercise a command works on: the one named, else the day's first with sets left (`not_found` when none). */
async function exerciseFor(
  store: WritableStore,
  ctx: CommandContext,
  logs: Logs,
  date: string,
  typed: string | undefined,
): Promise<{ ok: true; name: string } | CommandFailure> {
  const today = logs[date];
  if (typed === undefined) {
    const first = firstWithSetsLeft(today);
    return first
      ? { ok: true, name: first }
      : fail('not_found', { candidates: today?.plan.map(p => p.exercise) ?? [] });
  }
  return resolveName(
    typed,
    await knownExercises(store, ctx.athlete, logs),
    today?.plan.map(p => p.exercise),
  );
}

/** A load in the person's units. With `bodyweight` it is what is added (+) or taken off (-, assisted) bodyweight. */
const load = z.number();
const reps = z.number().int().min(1);
const dateField = z.iso.date().optional();
const exerciseField = z.string().min(1).optional();
/** A set in the person's units. `bodyweight`: the load is added to bodyweight (BW+10); no load means plain BW. */
const setInput = z.strictObject({ load: load.optional(), bodyweight: z.boolean().optional(), reps });
type SetInput = z.output<typeof setInput>;

/** The load as the person typed it ("62.5", "BW", "BW+10", "BW-20"), or null when a plain set has no load. */
function typedLoad(set: { load?: number | undefined; bodyweight?: boolean | undefined }): string | null {
  if (set.bodyweight) return set.load ? `BW${set.load > 0 ? '+' : '-'}${Math.abs(set.load)}` : 'BW';
  return set.load === undefined || set.load < 0 ? null : String(set.load);
}

/** `invalid_input` for a plain set with no load or a load under 0, at `path`. */
const badLoad = (path: (string | number)[]) => fail('invalid_input', { issues: [{ path, code: 'invalid_type' }] });

/** A set as the file holds it (kg) from what the person typed, the screens' way: `storeLoad` on the typed text. */
const toFile = (set: SetInput, units: Units): LogSet | null => {
  const typed = typedLoad(set);
  return typed === null ? null : { load: storeLoad(typed, units), reps: String(set.reps) };
};

/** A logged set in the person's units, for the result. */
const shown = (set: LogSet, units: Units): LogSet => ({ load: showLoad(set.load, units), reps: set.reps });

export const logSets = defineCommand({
  name: 'log_sets',
  input: z.strictObject({ date: dateField, exercise: exerciseField, sets: z.array(setInput).min(1) }),
  run: async (store, ctx, input) => {
    const day = input.date ?? ctx.today;
    // Sets done in the future are a mistyped date, and would become the next targets (#918).
    if (day > ctx.today) return fail('invalid_input', { issues: [{ path: ['date'], code: 'too_big' }] });
    const logs = await store.readLogs(ctx.athlete);
    const target = await exerciseFor(store, ctx, logs, day, input.exercise);
    if (!target.ok) return target;
    const sets = input.sets.map(s => toFile(s, ctx.units));
    const missing = sets.findIndex(s => s === null);
    if (missing >= 0) return badLoad(['sets', missing, 'load']);
    const first = loggedSets(logs[day], target.name).length + 1;
    for (const set of sets as LogSet[]) await store.appendSet(ctx.athlete, day, target.name, set.load, set.reps);
    return ok({ date: day, exercise: target.name, first, sets: (sets as LogSet[]).map(s => shown(s, ctx.units)) });
  },
});

/** The set as the person last saw it, in their units: compared to the file so an edit never hits another set. */
const expectedSet = z.strictObject({ load: load.optional(), bodyweight: z.boolean().optional(), reps });

/** The set in the file is the one the person saw (one decimal, as shown). */
function sameAsSeen(there: LogSet, seen: SetInput, units: Units): boolean {
  const parse = (text: string) => text.match(/^(BW)?\+?(-?\d+(?:\.\d+)?)?$/i);
  const a = parse(showLoad(there.load, units).replace(/\s+/g, ''));
  const b = parse(typedLoad(seen) ?? '');
  if (!a || !b || Boolean(a[1]) !== Boolean(b[1])) return false;
  return Math.abs(Number(a[2] ?? 0) - Number(b[2] ?? 0)) < 0.05 && Number(there.reps) === seen.reps;
}

type SetTarget = { ok: true; day: string; exercise: string; index: number; there: LogSet };

/** The Nth logged set of the exercise, checked against what the person saw (`stale` when it differs). */
async function findSet(
  store: WritableStore,
  ctx: CommandContext,
  input: { date?: string | undefined; exercise?: string | undefined; set: number; expected?: SetInput | undefined },
): Promise<SetTarget | CommandFailure> {
  const day = input.date ?? ctx.today;
  const logs = await store.readLogs(ctx.athlete);
  const target = await exerciseFor(store, ctx, logs, day, input.exercise);
  if (!target.ok) return target;
  const there = loggedSets(logs[day], target.name)[input.set - 1];
  const path = logPath(ctx.athlete, day);
  if (!there) return fail('not_found', { path });
  if (input.expected && !sameAsSeen(there, input.expected, ctx.units)) return fail('stale', { path });
  return { ok: true, day, exercise: target.name, index: input.set - 1, there };
}

/** Which set: `set` counts from 1, as people do ("the second set"). */
const whichSet = {
  date: dateField,
  exercise: exerciseField,
  set: z.number().int().min(1),
  expected: expectedSet.optional(),
};

export const editSet = defineCommand({
  name: 'edit_set',
  input: z.strictObject({
    ...whichSet,
    load: load.optional(),
    bodyweight: z.boolean().optional(),
    reps: reps.optional(),
  }),
  run: async (store, ctx, input) => {
    const found = await findSet(store, ctx, input);
    if (!found.ok) return found;
    const { day, exercise, index, there } = found;
    // A load left out stays exactly as the file has it, as on Train (no kg → lb → kg drift). A new load keeps the
    // set bodyweight or not unless `bodyweight` says otherwise.
    const keep = input.load === undefined && input.bodyweight === undefined;
    const bodyweight = input.bodyweight ?? /^BW/i.test(there.load);
    const typed = keep ? null : typedLoad({ load: input.load, bodyweight });
    if (!keep && typed === null) return badLoad(['load']);
    const after = {
      load: typed === null ? there.load : storeLoad(typed, ctx.units),
      reps: String(input.reps ?? there.reps),
    };
    await store.updateSet(ctx.athlete, day, exercise, index, after, there);
    const before = shown(there, ctx.units);
    return ok({ date: day, exercise, set: input.set, before, after: shown(after, ctx.units) });
  },
});

export const deleteSet = defineCommand({
  name: 'delete_set',
  input: z.strictObject(whichSet),
  run: async (store, ctx, input) => {
    const found = await findSet(store, ctx, input);
    if (!found.ok) return found;
    await store.updateSet(ctx.athlete, found.day, found.exercise, found.index, null, found.there);
    return ok({ date: found.day, exercise: found.exercise, set: input.set, deleted: shown(found.there, ctx.units) });
  },
});

/** The split's sessions and the logs, or `not_found` when there is no split with sessions. */
async function readSplit(store: WritableStore, athlete: string) {
  const md = await store.readProgramMd(athlete);
  const program = md ? parseProgram(md) : null;
  const logs = await store.readLogs(athlete);
  return { md, program: program?.sessions.length ? program : null, logs };
}

/** Why no session is due: the day already has one, or an earlier workout is still open (`already_exists`), or none is. */
function whyNotDue(logs: Logs, athlete: string, day: string, hour?: number): CommandFailure {
  if (logs[day]) return fail('already_exists', { path: logPath(athlete, day) });
  const open = activeDates(logs, day, hour).at(-1);
  return open && open < day && !isComplete(logs[open])
    ? fail('already_exists', { path: logPath(athlete, open) })
    : fail('not_found');
}

export const startSession = defineCommand({
  name: 'start_session',
  input: z.strictObject({ date: dateField }),
  run: async (store, ctx, input) => {
    const day = input.date ?? ctx.today;
    const { md, program, logs } = await readSplit(store, ctx.athlete);
    const hour = day === ctx.today ? ctx.hour : undefined; // the grace past midnight is only for today
    // Train's Start: the session the split has due, planned with the last weights, never one picked here.
    const plan = program ? planNext(logs, md, day, hour) : null;
    if (!plan) return whyNotDue(logs, ctx.athlete, day, hour);
    const session = parseLog(plan.text).session;
    // Only today: a day named by date is filled, never by taking another day's plan.
    const movedFrom = day === ctx.today ? await pullPlanForward(store, ctx.athlete, session, day) : null;
    if (movedFrom) return ok({ date: day, session, movedFrom });
    await store.createDay(ctx.athlete, plan.date, plan.text);
    return ok({ date: day, session });
  },
});

const sessionNames = (sessions: ProgramSession[]) => new Map(sessions.map(s => [key(s.name), s.name]));

export const swapSession = defineCommand({
  name: 'swap_session',
  input: z.strictObject({ date: dateField, session: z.string().min(1) }),
  run: async (store, ctx, input) => {
    const day = input.date ?? ctx.today;
    const { program, logs } = await readSplit(store, ctx.athlete);
    if (!program) return fail('not_found');
    const name = resolveName(input.session, sessionNames(program.sessions));
    if (!name.ok)
      return name.code === 'not_found' ? fail('not_found', { candidates: program.sessions.map(s => s.name) }) : name;
    const session = program.sessions.find(s => s.name === name.name)!;
    const movedFrom = day === ctx.today ? await pullPlanForward(store, ctx.athlete, session.name, day) : null;
    if (movedFrom) return ok({ date: day, session: session.name, was: logs[day]?.session ?? null, movedFrom });
    // Train's "Do a different session": refused once a set is logged that day. The rotation is left as it is.
    if (!(await store.replaceDay(ctx.athlete, day, planText(session, logs, day)))) {
      return fail('already_exists', { path: logPath(ctx.athlete, day) });
    }
    return ok({ date: day, session: session.name, was: logs[day]?.session ?? null });
  },
});

export const SET_COMMANDS = [logSets, editSet, deleteSet, startSession, swapSession];
