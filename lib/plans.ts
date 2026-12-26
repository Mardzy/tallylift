// Dated plans that were not done on their day (#577, part 5 of #31): "bump, don't skip".
import { addDays } from './dates.ts';
import { isCardioOnlyLog } from './parse-log.ts';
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
export function earlyPlanDate(logs: Logs, session: string, today: string): string | null {
  const day = logs[today];
  if (day && !isCardioOnlyLog(day)) return null;
  const nearest = upcomingPlans(logs, today)[0];
  const same = (name: string) => name.trim().toLowerCase();
  return nearest && same(logs[nearest]!.session) === same(session) ? nearest : null;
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
