import { Caption1, mergeClasses } from '@fluentui/react-components';
import { Button } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';
import type { WeekDay } from './weekDays';

/** One day of the week: today closes the sheet, a logged day opens in Results, any other day can't be opened. */
export function WeekDayButton({ day }: { day: WeekDay }) {
  const c = useTrainHomeStyles();
  const closeSheet = useTrainScreenContext(s => s.closeSheet);
  const label = strings.weekDay({
    weekday: strings.weekdayName(day.weekdayIndex),
    day: day.day,
    note: day.logged ? strings.weekLogged : day.today ? '' : strings.weekNothing,
  });
  const content = (
    <span className={c.weekCell}>
      <Caption1>{strings.weekdayLetter(day.weekdayIndex)}</Caption1>
      <span>{day.day}</span>
      <span className={mergeClasses(c.dot, !day.logged && c.dotHidden)} aria-hidden="true" />
    </span>
  );
  const shared = {
    'aria-label': label,
    // Days that open something look like buttons (outlined); days that do nothing stay plain and greyed out (#750).
    appearance: day.today ? ('primary' as const) : day.logged ? ('outline' as const) : ('subtle' as const),
    className: mergeClasses(c.weekDay, day.today && c.weekDayToday),
  };
  if (day.today)
    return (
      <Button {...shared} aria-current="date" onClick={closeSheet}>
        {content}
      </Button>
    );
  if (day.logged)
    return (
      <Button {...shared} as="a" href={`#/history/${day.date}`}>
        {content}
      </Button>
    );
  return (
    <Button {...shared} disabled>
      {content}
    </Button>
  );
}
