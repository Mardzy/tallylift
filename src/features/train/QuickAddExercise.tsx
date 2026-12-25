import { Caption1, Field } from '@fluentui/react-components';
import * as React from 'react';
import { SearchSelect } from '../../shared/forms';
import { useQuickAddContext } from './QuickAddContext';
import { strings } from './strings';

/** The exercise to log: search the exercises that are not archived by typing part of the name. */
export function QuickAddExercise() {
  const options = useQuickAddContext(s => s.options);
  const exercise = useQuickAddContext(s => s.exercise);
  const onExercise = useQuickAddContext(s => s.onExercise);
  const exerciseError = useQuickAddContext(s => s.exerciseError);
  const items = React.useMemo(() => options.map(o => ({ value: o.id, label: o.name })), [options]);
  return (
    <Field
      label={strings.quickAdd.exercise}
      {...(exerciseError && { validationState: 'error' as const, validationMessage: exerciseError })}
    >
      {options.length === 0 ? (
        <Caption1>{strings.quickAdd.noExercises}</Caption1>
      ) : (
        <SearchSelect options={items} value={exercise} onSelect={onExercise} />
      )}
    </Field>
  );
}
