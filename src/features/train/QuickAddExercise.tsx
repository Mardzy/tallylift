import { Caption1, Field, Select } from '@fluentui/react-components';
import { useQuickAddContext } from './QuickAddContext';
import { strings } from './strings';

/** The exercise to log: a list of the exercises that are not archived. */
export function QuickAddExercise() {
  const options = useQuickAddContext(s => s.options);
  const exercise = useQuickAddContext(s => s.exercise);
  const onExercise = useQuickAddContext(s => s.onExercise);
  return (
    <Field label={strings.quickAdd.exercise}>
      {options.length === 0 ? (
        <Caption1>{strings.quickAdd.noExercises}</Caption1>
      ) : (
        <Select value={exercise} onChange={onExercise}>
          {options.map(o => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
