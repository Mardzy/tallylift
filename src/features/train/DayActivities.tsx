import { Body1 } from '@fluentui/react-components';
import type { Activity } from '../../../lib/cardio';
import { formatDate } from '../../../lib/dates';
import { DayActivityRow } from './DayActivityRow';
import { strings } from './strings';
import { useDayActivitiesStyles } from './useDayActivitiesStyles.styles';

/** The activities of a day, under its lifting; a day with none renders nothing. */
export function DayActivities({ day, activities }: { day: string; activities: readonly Activity[] }) {
  const c = useDayActivitiesStyles({});
  if (!activities.length) return null;
  return (
    <section aria-label={strings.dayActivities} className={c.root}>
      <Body1>{strings.dayActivitiesOn(formatDate(day))}</Body1>
      <ul className={c.list}>
        {activities.map((a, i) => (
          <DayActivityRow key={`${i}-${a.name}-${a.minutes}`} activity={a} />
        ))}
      </ul>
    </section>
  );
}
