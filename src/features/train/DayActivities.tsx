import { Body1 } from '@fluentui/react-components';
import * as React from 'react';
import type { Activity } from '../../../lib/cardio';
import { formatDate } from '../../../lib/dates';
import { ActivityErrorBar } from './ActivityErrorBar';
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
  const heading = React.useRef<HTMLDivElement>(null);
  const count = React.useRef(activities.length);
  // A delete removes the focused button: keep keyboard and screen-reader users in the section, at its heading.
  React.useEffect(() => {
    if (activities.length < count.current) heading.current?.focus();
    count.current = activities.length;
  }, [activities.length]);
  if (!activities.length && !error) return null;
  return (
    <section aria-label={strings.dayActivities} className={c.root}>
      <div ref={heading} tabIndex={-1}>
        <Body1>{strings.dayActivitiesOn(formatDate(day))}</Body1>
      </div>
      {error ? <ActivityErrorBar message={error} /> : null}
      <ul className={c.list}>
        {activities.map((a, i) => (
          <DayActivityRow key={`${i}-${a.name}-${a.minutes}`} activity={a} index={i} onDelete={onDelete} />
        ))}
      </ul>
    </section>
  );
}
