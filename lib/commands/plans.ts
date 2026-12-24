// Dated plans (#574, part of #31): put a session on a date, move it, take it off.
//
// A planned date is the day file the coach plugin already reads (`status: planned` and a `## Plan`), so these
// commands write nothing new (lib/store/CONTRACT.md, "Upcoming plans"). All three refuse a day that has sets.
import { z } from 'zod';
import { planText } from '../active.ts';
import { bumpForActivity, bumpMissed, type PlanMove } from '../plans.ts';
import { parseProgram } from '../program.ts';
import type { PlanChange, WritableStore } from '../store/fs-store.ts';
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

export const planSession = defineCommand({
  name: 'plan_session',
  input: z.strictObject({ date: dayField, session: z.string().min(1) }),
  run: async (store, ctx, input) => {
    if (input.date < ctx.today) return past('date');
    const md = await store.readProgramMd(ctx.athlete);
    const program = md ? parseProgram(md) : null;
    if (!program?.sessions.length) return fail('not_found');
    if (program.status !== 'active') return fail('not_found', { reason: 'program_not_active' });
    // Only sessions with exercises: a plan with no exercise lines would be an empty `## Plan` nobody can see or remove.
    const usable = program.sessions.filter(s => s.sections.some(x => x.slots.length));
    const known = new Map(usable.map(s => [s.name.trim().replace(/\s+/g, ' ').toLowerCase(), s.name]));
    const name = resolveName(input.session, known);
    if (!name.ok) return name.code === 'not_found' ? fail('not_found', { candidates: usable.map(s => s.name) }) : name;
    const session = usable.find(s => s.name === name.name)!;
    const text = planText(session, await store.readLogs(ctx.athlete), input.date);
    if (!(await store.planSession(ctx.athlete, input.date, text)))
      return fail('already_exists', { path: logPath(ctx.athlete, input.date), reason: 'taken' });
    return ok({ date: input.date, session: session.name });
  },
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
  const md = await store.readProgramMd(ctx.athlete);
  const program = md ? parseProgram(md) : null;
  if (!program?.sessions.length) return none(fail('not_found'));
  if (program.status !== 'active') return none(fail('not_found', { reason: 'program_not_active' }));
  const usable = program.sessions.filter(s => s.sections.some(x => x.slots.length));
  const known = new Map(usable.map(s => [s.name.trim().replace(/\s+/g, ' ').toLowerCase(), s.name]));
  const name = resolveName(input.session, known);
  if (!name.ok)
    return none(name.code === 'not_found' ? fail('not_found', { candidates: usable.map(s => s.name) }) : name);
  const session = usable.find(s => s.name === name.name)!;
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

export const PLAN_COMMANDS = [planSession, movePlan, changePlanSession, removePlan];
