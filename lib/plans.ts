// Dated plans: several weeks laid out over chosen weekdays (#876), and the ones that were not done on their day
// (#577, part 5 of #31): "bump, don't skip".
import { currentName, dueIndex, rotationList, startedHistory } from './active.ts';
import { addDays } from './dates.ts';
import { isCardioOnlyLog } from './parse-log.ts';
import type { Program, ProgramSession } from './program.ts';
import { upcomingPlans } from './session.ts';
import type { Logs } from './types.ts';

/** One dated plan changing day. */
export interface PlanMove {
  from: string;
  to: string;
}

const startedOn = (log: Logs[string]) => log.actual.some(a => a.sets.length);

/**
 * The plans whose date passed without being started, oldest first: `status: planned`, a plan, no set logged. A day
 * with cardio or notes written on it is left out, because those belong to that date and the plan cannot move off it.
 * `held` is the store's own test (any non-blank line), so what is counted here is never refused there.
 */
export function missedPlans(logs: Logs, today: string): string[] {
  return Object.keys(logs)
    .filter(d => {
      const log = logs[d];
      return (
        d < today &&
        !!log &&
        log.status === 'planned' &&
        log.plan.length > 0 &&
        !startedOn(log) &&
        !log.cardio &&
        !log.held
      );
    })
    .sort();
}

/**
 * The moves that carry missed plans along: the missed plans and every upcoming one shift forward by as many plans as
 * were missed, each onto the next planned date, so no session is skipped and the gaps between plans stay. The last
 * ones need dates past the final plan: the next free days (days with no file), counted from today when nothing is
 * planned ahead. Pure; the order is the order to apply them in (last plan first), so every step has a free target and
 * stopping after any step leaves a valid set of plans. Nothing missed: no moves.
 */
export function bumpMissed(logs: Logs, today: string): PlanMove[] {
  const missed = missedPlans(logs, today);
  if (!missed.length) return [];
  const ahead = upcomingPlans(logs, today);
  const targets = [...ahead];
  let day = ahead.length ? addDays(ahead.at(-1)!, 1) : today;
  while (targets.length < missed.length + ahead.length) {
    if (!logs[day]) targets.push(day);
    day = addDays(day, 1);
  }
  const plans = [...missed, ...ahead];
  return plans.map((from, i) => ({ from, to: targets[i]! })).reverse();
}

/**
 * Training early (#878): the date of the plan that doing `session` on `today` brings forward, or null. Only the nearest
 * plan ahead counts, only when it is that session, and only when today has nothing planned (no file, or activities only).
 * Whether that plan can leave its day (cardio or notes on it) is the store's test in `movePlan`.
 */
export function earlyPlanDate(logs: Logs, session: string, today: string, program?: Program): string | null {
  const day = logs[today];
  if (day && !isCardioOnlyLog(day)) return null;
  const nearest = upcomingPlans(logs, today)[0];
  const same = (name: string) => name.trim().toLowerCase();
  if (!nearest) return null;
  // The plan may be dated under a name the session had before a rename.
  const planned = logs[nearest]!.session;
  return same(program ? currentName(program, planned) : planned) === same(session) ? nearest : null;
}

/**
 * Room for an activity planned on `date`, a day after `today` that holds a planned session: that session and every
 * later plan move forward one planned date, the last onto the next free day after the final plan (a day with no
 * file). Nothing is skipped; the activity takes the day. Pure; the order is the order to apply them in (last plan
 * first), so every step has a free target. A later plan that has cardio or notes written on it cannot move, so it is left
 * out and stays on its day. No moves when the day has no unstarted plan, or when it already has cardio or notes written
 * on it (the person put something there already, and the plan cannot leave such a day).
 * Activities never move the rotation: only a plan sitting on the day the activity is planned for does.
 */
export function bumpForActivity(logs: Logs, date: string, today: string): PlanMove[] {
  const log = logs[date];
  // A plan with cardio or notes written on it cannot move: it stays on its day, and the others go around it.
  const plans = upcomingPlans(logs, today).filter(d => d >= date && !logs[d]?.cardio && !logs[d]?.held);
  if (plans[0] !== date || !log) return [];
  const targets = plans.slice(1);
  let day = addDays(plans.at(-1)!, 1);
  while (targets.length < plans.length) {
    if (!logs[day]) targets.push(day);
    day = addDays(day, 1);
  }
  return plans.map((from, i) => ({ from, to: targets[i]! })).reverse();
}

/** What to lay out: ISO weekdays (1 Monday to 7 Sunday), how long, the first day looked at and the first session. */
export interface WeeksRequest {
  weekdays: readonly number[];
  weeks: 2 | 4;
  start: string;
  first: string;
  /** Which rotation position `first` means, for a rotation that names it twice. */
  at?: number | undefined;
}

export interface DatedSession {
  date: string;
  session: string;
}

/** A session with no exercises is never planned: its `## Plan` would be empty, so nobody could see or remove it. */
export const hasExercises = (s: ProgramSession): boolean => s.sections.some(x => x.slots.length);

/** ISO weekday of a yyyy-mm-dd date: 1 Monday to 7 Sunday. */
const weekday = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

/**
 * Lay the rotation over the chosen weekdays, in the `weeks` × 7 days from `start`. A day takes a plan when it has no
 * file or holds only activities (what `plan_session` accepts); any other day is listed in `skipped` and left as it is,
 * and its session goes to the next free day, so the rotation keeps its order. The first session is `first` at its
 * next place in the rotation, counting from the one that is due (it matters when the rotation names it twice).
 * Sessions with no exercises are passed over. Null when `first` is not a session of the rotation with exercises. Pure.
 */
export function planWeeks(
  program: Program,
  logs: Logs,
  { weekdays, weeks, start, first, at: wanted }: WeeksRequest,
): { plans: DatedSession[]; skipped: string[] } | null {
  const list = rotationList(program);
  const due = dueIndex(list, startedHistory(logs, program));
  const fits = (i: number) => list[i]?.name === first && hasExercises(list[i]!);
  const at = wanted !== undefined && fits(wanted) ? wanted : list.map((_, k) => (due + k) % list.length).find(fits);
  if (at === undefined) return null;
  const order = [...list.slice(at), ...list.slice(0, at)].filter(hasExercises);
  const plans: DatedSession[] = [];
  const skipped: string[] = [];
  for (let n = 0; n < weeks * 7; n++) {
    const date = addDays(start, n);
    if (!weekdays.includes(weekday(date))) continue;
    const log = logs[date];
    if (log && !isCardioOnlyLog(log)) skipped.push(date);
    else plans.push({ date, session: order[plans.length % order.length]!.name });
  }
  return { plans, skipped };
}

/**
 * The session to start several weeks with, and its rotation position: the one after the last plan from `today` on,
 * else the one the rotation has due. A rotation that names a session twice is placed by the plans leading up to the
 * last one. Sessions with no exercises are passed over; null when the rotation has none with exercises. Pure.
 */
export function weeksFirst(program: Program, logs: Logs, today: string): { session: string; at: number } | null {
  const list = rotationList(program);
  const turn = list.flatMap((s, i) => (hasExercises(s) ? [i] : []));
  if (!turn.length) return null;
  const planned = Object.keys(logs)
    .filter(d => d >= today && logs[d]?.status === 'planned' && logs[d].plan.length && !startedOn(logs[d]))
    .sort()
    .map(d => currentName(program, logs[d]!.session, d).trim().toLowerCase());
  const name = (k: number) => list[turn[((k % turn.length) + turn.length) % turn.length]!]!.name.toLowerCase();
  /** How many of the latest plans run in rotation order up to position `k` of `turn`. */
  const run = (k: number) => {
    let n = 0;
    while (n < planned.length && planned[planned.length - 1 - n] === name(k - n)) n++;
    return n;
  };
  const due = dueIndex(list, startedHistory(logs, program));
  const from = Math.max(
    0,
    turn.findIndex(i => i >= due),
  );
  // Ties go to the position reached first counting from the due session.
  let best = -1;
  for (let k = from; k < from + turn.length; k++) if (run(k) > (best < 0 ? 0 : run(best))) best = k;
  const at = turn[(best < 0 ? from : best + 1) % turn.length]!;
  return { session: list[at]!.name, at };
}
