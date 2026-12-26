import { mergeClasses } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../../ui';
import { useCalendarContext } from './calendarContext';
import type { CalendarDay } from './monthDays';
import { strings } from './strings';
import { useCalendarMarkStyles } from './useCalendarMarkStyles.styles';

/** One day of the month: its number and a mark for what it holds; a tap shows the day. */
export function CalendarDayButton({ day }: { day: CalendarDay }) {
  const c = useCalendarMarkStyles();
  const selected = useCalendarContext(s => s.selected === day.date);
  const select = useCalendarContext(s => s.select);
  const onClick = React.useCallback(() => select(day.date), [select, day.date]);
  const session = day.done ?? day.planned;
  return (
    <Button
      appearance="subtle"
      className={mergeClasses(c.day, selected && c.selected)}
      aria-label={strings.calendarDay(day)}
      aria-pressed={selected}
      aria-current={day.today ? 'date' : undefined}
      onClick={onClick}
    >
      <span className={c.cell}>
        <span className={mergeClasses(day.today && c.today)}>{day.day}</span>
        {/* A space in the text, so the name holds what the day shows as words. */}{' '}
        {session && <span className={mergeClasses(c.pill, day.done ? c.done : c.planned)}>{session}</span>}
        {/* Its own line, so a day with a session and a run shows both. */}
        {(day.activity || !session) && (
          <span className={c.none}>{day.activity && <span className={c.activity} data-mark="activity" />}</span>
        )}
      </span>
    </Button>
  );
}
