import { Checkbox } from '@fluentui/react-components';
import * as React from 'react';
import { useCalendarContext } from './calendarContext';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** One training day's checkbox. */
export function CalendarWeekday({ day }: { day: number }) {
  const c = useCalendarStyles();
  const checked = useCalendarContext(s => s.plans.weeks.weekdays.includes(day));
  const toggle = useCalendarContext(s => s.plans.weeks.toggle);
  const onChange = React.useCallback(() => toggle(day), [toggle, day]);
  return (
    <Checkbox
      className={c.checkbox}
      indicator={{ className: c.checkboxPart }}
      label={{ className: c.checkboxPart, children: strings.weekdayName(day - 1) }}
      checked={checked}
      onChange={onChange}
    />
  );
}
