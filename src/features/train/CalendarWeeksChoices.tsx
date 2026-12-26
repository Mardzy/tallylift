import { Field, Select } from '@fluentui/react-components';
import * as React from 'react';
import { useCalendarContext } from './calendarContext';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** How long to plan for, and which session comes first. */
export function CalendarWeeksChoices() {
  const c = useCalendarStyles();
  const weeks = useCalendarContext(s => s.plans.weeks.weeks);
  const first = useCalendarContext(s => s.plans.weeks.first);
  const sessions = useCalendarContext(s => s.plans.weeks.sessions);
  const setWeeks = useCalendarContext(s => s.plans.weeks.setWeeks);
  const setFirst = useCalendarContext(s => s.plans.weeks.setFirst);
  const onWeeks = React.useCallback(
    (_: unknown, data: { value: string }) => setWeeks(data.value === '2' ? 2 : 4),
    [setWeeks],
  );
  const onFirst = React.useCallback((_: unknown, data: { value: string }) => setFirst(data.value), [setFirst]);
  return (
    <>
      <Field label={strings.weeksLength}>
        <Select className={c.control} value={String(weeks)} onChange={onWeeks}>
          <option value="2">{strings.weeksCount(2)}</option>
          <option value="4">{strings.weeksCount(4)}</option>
        </Select>
      </Field>
      <Field label={strings.weeksFirst}>
        <Select className={c.control} value={first} onChange={onFirst}>
          {sessions.map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}
