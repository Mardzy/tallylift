// Dated plans (#574, part of #31): put a session on a date, move it, take it off.
//
// A planned date is the day file the coach plugin already reads (`status: planned` and a `## Plan`), so these
// commands write nothing new (lib/store/CONTRACT.md, "Upcoming plans"). All three refuse a day that has sets.
import { z } from 'zod';
import { planText } from '../active.ts';
import { parseProgram } from '../program.ts';
import type { PlanChange } from '../store/fs-store.ts';
import { defineCommand, fail, ok, type CommandFailure } from './define.ts';
import { resolveName } from './sets.ts';

const logPath = (athlete: string, date: string) => `athletes/${athlete}/log/${date}.md`;
const dayField = z.iso.date();

/** A refused plan change as a failure; `where` is the file the refusal is about. */
const refused = (change: Exclude<PlanChange, 'done'>, athlete: string, where: string): CommandFailure =>
  fail(change === 'no_plan' ? 'not_found' : 'already_exists', { path: logPath(athlete, where) });

export const planSession = defineCommand({
  name: 'plan_session',
  input: z.strictObject({ date: dayField, session: z.string().min(1) }),
  run: async (store, ctx, input) => {
    const md = await store.readProgramMd(ctx.athlete);
    const program = md ? parseProgram(md) : null;
    if (!program?.sessions.length) return fail('not_found');
    const known = new Map(program.sessions.map(s => [s.name.trim().replace(/\s+/g, ' ').toLowerCase(), s.name]));
    const name = resolveName(input.session, known);
    if (!name.ok)
      return name.code === 'not_found' ? fail('not_found', { candidates: program.sessions.map(s => s.name) }) : name;
    const session = program.sessions.find(s => s.name === name.name)!;
    const text = planText(session, await store.readLogs(ctx.athlete), input.date);
    if (!(await store.planSession(ctx.athlete, input.date, text)))
      return fail('already_exists', { path: logPath(ctx.athlete, input.date) });
    return ok({ date: input.date, session: session.name });
  },
});

export const movePlan = defineCommand({
  name: 'move_plan',
  input: z.strictObject({ from: dayField, to: dayField }),
  run: async (store, ctx, input) => {
    const change = await store.movePlan(ctx.athlete, input.from, input.to);
    if (change === 'done') return ok({ from: input.from, to: input.to });
    return refused(change, ctx.athlete, change === 'exists' ? input.to : input.from);
  },
});

export const removePlan = defineCommand({
  name: 'remove_plan',
  input: z.strictObject({ date: dayField }),
  run: async (store, ctx, input) => {
    const change = await store.removePlan(ctx.athlete, input.date);
    return change === 'done' ? ok({ date: input.date }) : refused(change, ctx.athlete, input.date);
  },
});

export const PLAN_COMMANDS = [planSession, movePlan, removePlan];
