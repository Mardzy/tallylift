import * as React from 'react';
import { Button } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { strings } from './strings';

/** Opens Plan several weeks, starting on the selected day. Only with a split there is something to plan from. */
export function CalendarWeeksButton({ date }: { date: string }) {
  const any = useCalendarContext(s => s.plans.weeks.sessions.length > 0);
  const open = useCalendarContext(s => s.plans.weeks.open);
  const onOpen = React.useCallback(() => open(date), [open, date]);
  if (!any) return null;
  return (
    <Button appearance="primary" onClick={onOpen}>
      {strings.weeksTitle}
    </Button>
  );
}
