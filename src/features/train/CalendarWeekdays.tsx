import { Body1 } from '@fluentui/react-components';
import { CalendarWeekday } from './CalendarWeekday';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** The training days, Monday first, as ISO weekdays 1 to 7. */
export function CalendarWeekdays() {
  const c = useCalendarStyles();
  return (
    // Not a Field: it gives every control inside it one id, so each word would tick the same box.
    <div role="group" aria-label={strings.weeksDays}>
      <Body1>{strings.weeksDays}</Body1>
      <div className={c.weekdays}>
        {[1, 2, 3, 4, 5, 6, 7].map(day => (
          <CalendarWeekday key={day} day={day} />
        ))}
      </div>
    </div>
  );
}
