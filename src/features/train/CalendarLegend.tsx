import { Caption1, mergeClasses } from '@fluentui/react-components';
import { strings } from './strings';
import { useCalendarMarkStyles } from './useCalendarMarkStyles.styles';

/** What the three marks mean. */
export function CalendarLegend() {
  const c = useCalendarMarkStyles();
  return (
    <Caption1 as="p" className={c.legend}>
      <span className={c.key}>
        <span className={mergeClasses(c.pill, c.swatch, c.done)} aria-hidden="true" />
        {strings.calendarDone}
      </span>
      <span className={c.key}>
        <span className={mergeClasses(c.pill, c.swatch, c.planned)} aria-hidden="true" />
        {strings.calendarPlanned}
      </span>
      <span className={c.key}>
        <span className={c.activity} aria-hidden="true" />
        {strings.calendarActivity}
      </span>
    </Caption1>
  );
}
