import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import type { Activity } from '../../../lib/cardio';
import { formatDate } from '../../../lib/dates';
import { DayActivityRow } from './DayActivityRow';
import { strings } from './strings';
import { useDayActivitiesStyles } from './useDayActivitiesStyles.styles';

interface DayActivitiesProps {
  day: string;
  activities: readonly Activity[];
  /** Why the last delete or undo failed, or null. */
  error: string | null;
  onDelete: (index: number) => void;
}

/** The activities of a day, under its lifting, each with Delete; a day with none renders nothing. */
export function DayActivities({ day, activities, error, onDelete }: DayActivitiesProps) {
  const c = useDayActivitiesStyles({});
  if (!activities.length && !error) return null;
  return (
    <section aria-label={strings.dayActivities} className={c.root}>
      <Body1>{strings.dayActivitiesOn(formatDate(day))}</Body1>
      {error ? (
        <MessageBar intent="error">
          <MessageBarBody role="alert">{error}</MessageBarBody>
        </MessageBar>
      ) : null}
      <ul className={c.list}>
        {activities.map((a, i) => (
          <DayActivityRow key={`${i}-${a.name}-${a.minutes}`} activity={a} index={i} onDelete={onDelete} />
        ))}
      </ul>
    </section>
  );
}
