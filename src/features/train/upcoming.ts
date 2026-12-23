import { upcomingPlans } from '../../../lib/session';
import type { Logs } from '../../../lib/types';

/** One plan ahead: the day it is on and the session planned there. */
export interface UpcomingPlan {
  date: string;
  session: string;
}

/** The plans dated after `today` that are not started, oldest first (#576). Empty when nothing is planned. */
export function upcomingList(logs: Logs | undefined, today: string): UpcomingPlan[] {
  if (!logs) return [];
  return upcomingPlans(logs, today).map(date => ({ date, session: logs[date]?.session ?? '' }));
}
