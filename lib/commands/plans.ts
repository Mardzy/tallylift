// Dated plans (#574, part of #31): put a session on a date, move it, take it off.
//
// A planned date is the day file the coach plugin already reads (`status: planned` and a `## Plan`), so these
// commands write nothing new (lib/store/CONTRACT.md, "Upcoming plans"). All of them leave a day that has sets alone.
import { z } from 'zod';
import { planText, rotationList } from '../active.ts';
import { bumpForActivity, bumpMissed, hasExercises, planWeeks, type DatedSession, type PlanMove } from '../plans.ts';
import { parseProgram, type Program, type ProgramSession } from '../program.ts';
import type { PlanChange, PlannedDay, WritableStore } from '../store/fs-store.ts';
import { defineCommand, fail, ok, type CommandContext, type CommandFailure, type CommandOutcome } from './define.ts';
import { resolveName } from './sets.ts';

const logPath = (athlete: string, date: string) => `athletes/${athlete}/log/${date}.md`;
const dayField = z.iso.date();

/** A refused plan change as a failure; `where` is the file the refusal is about. */
const refused = (change: Exclude<PlanChange, 'done'>, athlete: string, where: string): CommandFailure => {
  const path = logPath(athlete, where);
  if (change === 'no_plan') return fail('not_found', { path });
  return fail('already_exists', { path, reason: change === 'exists' ? 'taken' : change });
};

/** A target date before today: a plan ahead is for today or later (earlier days are logged, not planned). */
const past = (field: string): CommandFailure =>
  fail('invalid_input', { issues: [{ path: [field], code: 'too_small' }], reason: 'past' });

/** The session a typed name means among `sessions`; `not_found` lists their names, each once. */
function pickSession(
  typed: string,
  sessions: ProgramSession[],
): { ok: true; session: ProgramSession } | CommandFailure {
  const known = new Map(sessions.map(s => [s.name.trim().replace(/\s+/g, ' ').toLowerCase(), s.name]));
  const name = resolveName(typed, known);
  if (!name.ok)
    return name.code === 'not_found' ? fail('not_found', { candidates: [...new Set(known.values())] }) : name;
  return { ok: true, session: sessions.find(s => s.name === name.name)! };
}

/** The split to plan from, refused when there is none or it is paused or ended. */
async function activeProgram(
  store: WritableStore,
  athlete: string,
): Promise<{ ok: true; program: Program } | CommandFailure> {
  const md = await store.readProgramMd(athlete);
  const program = md ? parseProgram(md) : null;
  if (!program?.sessions.length) return fail('not_found');
  if (program.status !== 'active') return fail('not_found', { reason: 'program_not_active' });
  return { ok: true, program };
}

const planInput = z.strictObject({ date: dayField, session: z.string().min(1) });

/**
 * Plan a session on a day. Also hands back the day's file before and after (`planned`) for the app's exact Undo
 * (`store.revertPlan`); the command itself returns only codes and values, so that text never reaches the chat agent.
 */
export async function planSessionWithUndo(
  store: WritableStore,
  ctx: CommandContext,
  input: z.output<typeof planInput>,
): Promise<{ outcome: CommandOutcome<{ date: string; session: string }>; planned: PlannedDay | null }> {
  const none = (outcome: CommandOutcome<{ date: string; session: string }>) => ({ outcome, planned: null });
  if (input.date < ctx.today) return none(past('date'));
  const active = await activeProgram(store, ctx.athlete);
  if (!active.ok) return none(active);
  const picked = pickSession(input.session, active.program.sessions.filter(hasExercises));
  if (!picked.ok) return none(picked);
  const { session } = picked;
  const text = planText(session, await store.readLogs(ctx.athlete), input.date);
  const planned = await store.planSession(ctx.athlete, input.date, text);
  if (!planned) return none(fail('already_exists', { path: logPath(ctx.athlete, input.date), reason: 'taken' }));
  return { outcome: ok({ date: input.date, session: session.name }), planned };
}

export const planSession = defineCommand({
  name: 'plan_session',
  input: planInput,
  run: async (store, ctx, input) => (await planSessionWithUndo(store, ctx, input)).outcome,
});

export const movePlan = defineCommand({
  name: 'move_plan',
  input: z.strictObject({ from: dayField, to: dayField }),
  run: async (store, ctx, input) => {
    if (input.to < ctx.today) return past('to');
    const change = await store.movePlan(ctx.athlete, input.from, input.to);
    if (change === 'done') return ok({ from: input.from, to: input.to });
    return refused(change, ctx.athlete, change === 'exists' ? input.to : input.from);
  },
});

const changeInput = z.strictObject({
  date: dayField,
  session: z.string().min(1),
  /** The session the person saw on that day: refused as `stale` when the day has another one now. */
  expected: z.string().optional(),
});

/**
 * Put another session on a planned day. Also hands back the day's text as it was (`previous`) for the app's exact
 * Undo; the command itself returns only codes and values, so that text never reaches the chat agent.
 */
export async function changePlanWithUndo(
  store: WritableStore,
  ctx: CommandContext,
  input: z.output<typeof changeInput>,
): Promise<{ outcome: CommandOutcome<{ date: string; session: string }>; previous: string | null }> {
  const none = (outcome: CommandOutcome<{ date: string; session: string }>) => ({ outcome, previous: null });
  if (input.date < ctx.today) return none(past('date'));
  const active = await activeProgram(store, ctx.athlete);
  if (!active.ok) return none(active);
  const picked = pickSession(input.session, active.program.sessions.filter(hasExercises));
  if (!picked.ok) return none(picked);
  const { session } = picked;
  const text = planText(session, await store.readLogs(ctx.athlete), input.date);
  const { change, previous } = await store.changePlan(ctx.athlete, input.date, text, input.expected);
  if (change === 'stale') return none(fail('stale', { path: logPath(ctx.athlete, input.date) }));
  if (change !== 'done') return none(refused(change, ctx.athlete, input.date));
  return { outcome: ok({ date: input.date, session: session.name }), previous };
}

export const changePlanSession = defineCommand({
  name: 'change_plan_session',
  input: changeInput,
  run: async (store, ctx, input) => (await changePlanWithUndo(store, ctx, input)).outcome,
});

export const removePlan = defineCommand({
  name: 'remove_plan',
  input: z.strictObject({ date: dayField }),
  run: async (store, ctx, input) => {
    const change = await store.removePlan(ctx.athlete, input.date);
    return change === 'done' ? ok({ date: input.date }) : refused(change, ctx.athlete, input.date);
  },
});

/**
 * Move every missed plan along by the bump rule (`bumpMissed`), one `move_plan` at a time, last plan first. Run when
 * Train opens; asks nothing, and does nothing when no plan was missed. A refusal (the coach logged a set, a file
 * appeared, a sync moved things) stops the run: what moved so far is a valid set of plans, and the rest is worked out
 * again from the files next time. Returns the moves done.
 */
export async function applyBumpMissed(store: WritableStore, ctx: CommandContext): Promise<PlanMove[]> {
  const moves = bumpMissed(await store.readLogs(ctx.athlete), ctx.today);
  const done: PlanMove[] = [];
  for (const move of moves) {
    const result = await movePlan.run(store, ctx, move);
    if (!result.ok) break;
    done.push(move);
  }
  return done;
}

/**
 * Clear the day an activity is planned on (#572): a planned session on `date` and every later plan move along by the
 * bump rule (`bumpForActivity`), one `move_plan` at a time, last plan first. Returns the moves done, or the failure
 * that stopped it (what moved so far is a valid set of plans). The caller writes the activity only when it succeeds.
 */
export async function makeRoomForActivity(
  store: WritableStore,
  ctx: CommandContext,
  date: string,
): Promise<{ ok: true; moves: PlanMove[] } | { ok: false; moves: PlanMove[]; failure: CommandFailure }> {
  const moves = bumpForActivity(await store.readLogs(ctx.athlete), date, ctx.today);
  const done: PlanMove[] = [];
  for (const move of moves) {
    const result = await movePlan.run(store, ctx, move);
    if (!result.ok) return { ok: false, moves: done, failure: result };
    done.push(move);
  }
  return { ok: true, moves: done };
}

const weeksInput = z.strictObject({
  /** ISO weekdays: 1 Monday to 7 Sunday. */
  weekdays: z.array(z.int().min(1).max(7)).min(1),
  weeks: z.union([z.literal(2), z.literal(4)]),
  start: dayField,
  /** The first session, one of the rotation's. */
  session: z.string().min(1),
  /** Which rotation position that is, for a rotation that names the session twice. */
  at: z.int().min(0).optional(),
  /** The days the person was shown: refused as `stale`, with nothing written, when they would be others now. */
  expected: z.array(z.strictObject({ date: dayField, session: z.string() })).optional(),
});

/** A day `plan_weeks` wrote, with the file before and after: Undo puts back only a file that still reads as written. */
export type WrittenPlan = DatedSession & PlannedDay;

type WeeksOutcome = CommandOutcome<{ plans: DatedSession[]; skipped: string[] }>;

/** Writing a day threw partway. `written` is what is on disk, for `undoPlanWeeks`; the error is `cause`. */
export class PlanWeeksError extends Error {
  constructor(
    readonly written: WrittenPlan[],
    options: { cause: unknown },
  ) {
    super('planning several weeks threw', options);
    this.name = 'PlanWeeksError';
  }
}

/**
 * Plan 2 or 4 weeks (`planWeeks`), one day at a time, each with the text and the refusals `plan_session` has. A day
 * that got a file since the days were laid out stops the run with `already_exists`: what was written is a valid set
 * of plans. `written` lists it, on success and on refusal; a write that throws becomes a `PlanWeeksError` with it.
 */
export async function planWeeksWithUndo(
  store: WritableStore,
  ctx: CommandContext,
  input: z.output<typeof weeksInput>,
): Promise<{ outcome: WeeksOutcome; written: WrittenPlan[] }> {
  const none = (outcome: WeeksOutcome) => ({ outcome, written: [] });
  if (input.start < ctx.today) return none(past('start'));
  const active = await activeProgram(store, ctx.athlete);
  if (!active.ok) return none(active);
  const rotation = rotationList(active.program).filter(hasExercises);
  const picked = pickSession(input.session, rotation);
  if (!picked.ok) return none(picked);
  const logs = await store.readLogs(ctx.athlete);
  // `picked` is from the rotation, so there is always a layout.
  const layout = planWeeks(active.program, logs, { ...input, first: picked.session.name })!;
  const layoutKey = (days: DatedSession[]) => days.map(p => `${p.date} ${p.session}`).join('\n');
  if (input.expected && layoutKey(input.expected) !== layoutKey(layout.plans))
    return none(fail('stale', { path: logPath(ctx.athlete, input.start) }));
  const written: WrittenPlan[] = [];
  for (const plan of layout.plans) {
    const session = rotation.find(s => s.name === plan.session)!;
    try {
      const day = await store.planSession(ctx.athlete, plan.date, planText(session, logs, plan.date));
      if (!day) {
        const failure = fail('already_exists', { path: logPath(ctx.athlete, plan.date), reason: 'taken' });
        return { outcome: failure, written };
      }
      written.push({ ...plan, ...day });
    } catch (cause) {
      throw new PlanWeeksError(written, { cause });
    }
  }
  const plans = written.map(({ date, session }) => ({ date, session }));
  return { outcome: ok({ plans, skipped: layout.skipped }), written };
}

export const planWeeksCommand = defineCommand({
  name: 'plan_weeks',
  input: weeksInput,
  run: async (store, ctx, input) => (await planWeeksWithUndo(store, ctx, input)).outcome,
});

/**
 * Take back what `planWeeksWithUndo` wrote, last day first, each file exactly as it was before. A day changed in any
 * way since (a set, a note, other weights, another session, the plan already gone) is left as it is. A day that
 * couldn't be written back is in `failed`, to try again; the others are still done.
 */
export async function undoPlanWeeks(
  store: WritableStore,
  ctx: CommandContext,
  written: WrittenPlan[],
): Promise<{ removed: string[]; left: string[]; failed: WrittenPlan[] }> {
  const removed: string[] = [];
  const left: string[] = [];
  const failed: WrittenPlan[] = [];
  for (const day of [...written].reverse()) {
    try {
      ((await store.revertPlan(ctx.athlete, day.date, day)) ? removed : left).push(day.date);
    } catch {
      failed.unshift(day);
    }
  }
  return { removed, left, failed };
}

export const PLAN_COMMANDS = [planSession, movePlan, changePlanSession, removePlan, planWeeksCommand];
