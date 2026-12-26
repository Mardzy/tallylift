import { Body1 } from '@fluentui/react-components';
import { ListGroup } from '../../ui';
import { useCalendarContext } from './calendarContext';
import { CalendarPlanRow } from './CalendarPlanRow';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** A row per session of the split, on a day with no session. */
export function CalendarPlanRows({ date }: { date: string }) {
  const sessions = useCalendarContext(s => s.plans.add.sessions);
  const none = useCalendarContext(s => s.plans.add.none);
  const c = useCalendarStyles();
  if (none) return <Body1 className={c.muted}>{strings.planErrors.noSession}</Body1>;
  if (!sessions.length) return null;
  return (
    <ListGroup>
      {sessions.map(name => (
        <CalendarPlanRow key={name} date={date} session={name} />
      ))}
    </ListGroup>
  );
}
