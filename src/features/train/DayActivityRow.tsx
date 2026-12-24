import { Body1, Caption1 } from '@fluentui/react-components';
import type { Activity } from '../../../lib/cardio';
import { strings } from './strings';
import { useDayActivitiesStyles } from './useDayActivitiesStyles.styles';

/** One activity of a day: its name, minutes and calories, and the note under them. */
export function DayActivityRow({ activity }: { activity: Activity }) {
  const c = useDayActivitiesStyles({});
  const figures = [
    strings.dayActivityMinutes({ minutes: activity.minutes }),
    ...(activity.calories === null ? [] : [strings.dayActivityKcal({ calories: activity.calories })]),
  ].join(' · ');
  return (
    <li className={c.row}>
      <div className={c.top}>
        <Body1 className={c.name}>{activity.name}</Body1>
        <Caption1 className={c.figures}>{figures}</Caption1>
      </div>
      {activity.note ? <Caption1 className={c.note}>{activity.note}</Caption1> : null}
    </li>
  );
}
