import { Caption1 } from '@fluentui/react-components';
import { useCalendarContext } from './calendarContext';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';
import { weeksSummary } from './weeksSummary';

/** What the choices would add, or why they add nothing. */
export function CalendarWeeksPreview() {
  const c = useCalendarStyles();
  const plans = useCalendarContext(s => s.plans.weeks.plans);
  const days = useCalendarContext(s => s.plans.weeks.weekdays.length);
  return (
    <Caption1 className={c.text} role="status">
      {days ? (plans.length ? weeksSummary(plans) : strings.weeksFull) : strings.weeksNoDays}
    </Caption1>
  );
}
