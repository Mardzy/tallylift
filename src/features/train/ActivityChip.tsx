import * as React from 'react';
import { Button } from '../../ui';
import { useAddActivityContext } from './AddActivityContext';
import { useAddActivityStyles } from './useAddActivityStyles.styles';
import { strings } from './strings';

/** One activity done before: a tap fills the form from the last time. */
export function ActivityChip({ index }: { index: number }) {
  const activity = useAddActivityContext(s => s.remembered[index]);
  const onPick = useAddActivityContext(s => s.onPick);
  const pick = React.useCallback(() => activity && onPick(activity), [activity, onPick]);
  const classes = useAddActivityStyles({});
  if (!activity) return null;
  return (
    <Button
      appearance="outline"
      className={classes.chip}
      aria-label={strings.addActivity.chip({ name: activity.name, minutes: activity.minutes })}
      onClick={pick}
    >
      {activity.name}
    </Button>
  );
}
