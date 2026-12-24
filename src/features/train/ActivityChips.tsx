import { Label, useId } from '@fluentui/react-components';
import { ActivityChip } from './ActivityChip';
import { useAddActivityContext } from './AddActivityContext';
import { strings } from './strings';
import { useAddActivityStyles } from './useAddActivityStyles.styles';

/** The activities done before, one button each, as a labelled group. */
export function ActivityChips() {
  const count = useAddActivityContext(s => s.remembered.length);
  const classes = useAddActivityStyles({});
  const labelId = useId('used-before');
  if (!count) return null;
  return (
    <div>
      <Label id={labelId}>{strings.addActivity.chipsLabel}</Label>
      <div role="group" aria-labelledby={labelId} className={classes.chips}>
        {Array.from({ length: count }, (_, i) => (
          <ActivityChip key={i} index={i} />
        ))}
      </div>
    </div>
  );
}
