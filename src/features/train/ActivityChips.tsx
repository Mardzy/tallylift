import { Field } from '@fluentui/react-components';
import { ActivityChip } from './ActivityChip';
import { useAddActivityContext } from './AddActivityContext';
import { strings } from './strings';
import { useAddActivityStyles } from './useAddActivityStyles.styles';

/** The activities done before, one button each. */
export function ActivityChips() {
  const count = useAddActivityContext(s => s.remembered.length);
  const classes = useAddActivityStyles({});
  if (!count) return null;
  return (
    <Field label={strings.addActivity.chipsLabel}>
      <div className={classes.chips}>
        {Array.from({ length: count }, (_, i) => (
          <ActivityChip key={i} index={i} />
        ))}
      </div>
    </Field>
  );
}
