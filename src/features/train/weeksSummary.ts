import type { DatedSession } from '../../../lib/plans';
import { weekdayOf } from './monthDays';
import { strings } from './strings';

/** How many of the plans the preview names. */
const NAMED = 3;

/** "Adds 8 sessions: Wed 23 Legs, Fri 25 Pull A, Mon 28 Push A and 5 more." */
export function weeksSummary(plans: readonly DatedSession[]): string {
  const items = plans.slice(0, NAMED).map(p =>
    strings.weeksItem({
      weekday: strings.weekdayName(weekdayOf(p.date)),
      day: Number(p.date.slice(-2)),
      session: p.session,
    }),
  );
  return strings.weeksPreview({
    count: plans.length,
    items: items.join(strings.calendarJoin),
    more: Math.max(0, plans.length - NAMED),
  });
}
