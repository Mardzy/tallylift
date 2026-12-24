import { Body1, Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import type { Activity } from '../../../lib/cardio';
import { Button } from '../../ui';
import { strings } from './strings';
import { useDayActivitiesStyles } from './useDayActivitiesStyles.styles';

interface DayActivityRowProps {
  activity: Activity;
  /** Where the activity is in the day's list, which `onDelete` takes back. */
  index: number;
  onDelete: (index: number) => void;
}

/** One activity of a day: its name, minutes and calories, the note under them, and a Delete button. */
export function DayActivityRow({ activity, index, onDelete }: DayActivityRowProps) {
  const c = useDayActivitiesStyles({});
  const remove = React.useCallback(() => onDelete(index), [onDelete, index]);
  const figures = [
    strings.dayActivityMinutes({ minutes: activity.minutes }),
    ...(activity.calories === null ? [] : [strings.dayActivityKcal({ calories: activity.calories })]),
  ].join(' · ');
  return (
    <li className={c.row}>
      <div className={c.text}>
        <div className={c.top}>
          <Body1 className={c.name}>{activity.name}</Body1>
          <Caption1 className={c.figures}>{figures}</Caption1>
        </div>
        {activity.note ? <Caption1 className={c.note}>{activity.note}</Caption1> : null}
      </div>
      <Button appearance="subtle" aria-label={strings.dayActivityDeleteFor(activity.name)} onClick={remove}>
        {strings.dayActivityDelete}
      </Button>
    </li>
  );
}
