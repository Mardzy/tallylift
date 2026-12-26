import { Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import { Button, ChevronIcon, SectionHeader } from '../../ui';
import { CalendarDayButton } from './CalendarDayButton';
import { CalendarLegend } from './CalendarLegend';
import { useCalendarContext } from './calendarContext';
import { monthParts } from './monthDays';
import { strings } from './strings';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** One month, Monday first, with the arrows that change it and what the marks mean. */
export function CalendarMonth() {
  const c = useCalendarStyles();
  const month = useCalendarContext(s => s.month);
  const grid = useCalendarContext(s => s.grid);
  const step = useCalendarContext(s => s.step);
  const previous = React.useCallback(() => step(-1), [step]);
  const next = React.useCallback(() => step(1), [step]);
  const [year, number] = monthParts(month);
  return (
    <div className={c.month}>
      <div className={c.monthBar}>
        <Button
          appearance="subtle"
          aria-label={strings.calendarPrevious}
          icon={<ChevronIcon direction="left" />}
          onClick={previous}
        />
        <div aria-live="polite">
          <SectionHeader>{strings.calendarMonth({ month: strings.monthName(number - 1), year })}</SectionHeader>
        </div>
        <Button
          appearance="subtle"
          aria-label={strings.calendarNext}
          icon={<ChevronIcon direction="right" />}
          onClick={next}
        />
      </div>
      <div className={c.card}>
        <div className={c.grid}>
          {[0, 1, 2, 3, 4, 5, 6].map(i => (
            <Caption1 key={i} className={c.weekday} aria-hidden="true">
              {strings.weekdayLetter(i)}
            </Caption1>
          ))}
          {Array.from({ length: grid.blanks }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {grid.days.map(day => (
            <CalendarDayButton key={day.date} day={day} />
          ))}
        </div>
        <CalendarLegend />
      </div>
    </div>
  );
}
