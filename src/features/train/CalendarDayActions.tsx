import { useCalendarContext } from './calendarContext';
import { CalendarPlanRows } from './CalendarPlanRows';
import { CalendarPlannedButtons } from './CalendarPlannedButtons';
import { CalendarWeeksButton } from './CalendarWeeksButton';
import { strings } from './strings';
import { Button } from '../../ui';

/** What can be done with the selected day, from today on: plan it, change its plan, or add an activity. */
export function CalendarDayActions() {
  const date = useCalendarContext(s => s.detail.date);
  const session = useCalendarContext(s => s.detail.session);
  const state = useCalendarContext(s => s.detail.state);
  const ahead = useCalendarContext(s => s.detail.date >= s.today);
  if (!ahead) return null;
  return (
    <>
      {state === 'planned' && session ? <CalendarPlannedButtons date={date} session={session} /> : null}
      {session ? null : <CalendarPlanRows date={date} />}
      {session ? null : <CalendarWeeksButton date={date} />}
      <Button as="a" appearance="subtle" href={`#/activity/${date}`}>
        {strings.menuAddActivity}
      </Button>
    </>
  );
}
