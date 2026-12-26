import * as React from 'react';
import { ListRow } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { strings } from './strings';

/** One session the selected day can be planned with: a tap plans it. */
export function CalendarPlanRow({ date, session }: { date: string; session: string }) {
  const isNext = useCalendarContext(s => s.plans.add.next === session);
  const plan = useCalendarContext(s => s.plans.add.plan);
  const mirrored = useCalendarContext(s => s.mirrored);
  const tap = React.useCallback(() => plan(date, session), [plan, date, session]);
  return (
    <ListRow
      title={strings.calendarPlan(session)}
      {...(isNext ? { secondary: strings.calendarPlanNext } : {})}
      onClick={tap}
      mirrored={mirrored}
    />
  );
}
