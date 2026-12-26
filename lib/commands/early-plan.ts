// Training early (#878): the plan ahead for the session being done today comes to today.
import { earlyPlanDate } from '../plans.ts';
import type { WritableStore } from '../store/fs-store.ts';

/**
 * Move the nearest plan ahead to `today` when it is for `session` and today has nothing planned. Returns the date it
 * came from, which the caller reports, or null with nothing written: the caller then writes the day itself.
 */
export async function pullPlanForward(
  store: WritableStore,
  athlete: string,
  session: string,
  today: string,
): Promise<string | null> {
  const from = earlyPlanDate(await store.readLogs(athlete), session, today);
  if (!from) return null;
  const change = await store.movePlan(athlete, from, today, { overActivities: true });
  return change === 'done' ? from : null;
}
