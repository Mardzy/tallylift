import { ListGroup } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { CalendarPlanRow } from './CalendarPlanRow';

/** A row per session of the split, on a day with no session. */
export function CalendarPlanRows({ date }: { date: string }) {
  const sessions = useCalendarContext(s => s.plans.add.sessions);
  if (!sessions.length) return null;
  return (
    <ListGroup>
      {sessions.map(name => (
        <CalendarPlanRow key={name} date={date} session={name} />
      ))}
    </ListGroup>
  );
}
