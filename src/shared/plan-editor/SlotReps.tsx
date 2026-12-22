import { Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';
import { useSessionEditorStyles } from './useSessionEditorStyles.styles';

/** The reps of one exercise, typed as 8 or 8-12; a bad entry is told off and not saved. */
export function SlotReps({ index }: { index: number }) {
  const value = useSessionEditorContext(s => s.repsFor(index));
  const invalid = useSessionEditorContext(s => s.repsInvalid(index));
  const setReps = useSessionEditorContext(s => s.setReps);
  const classes = useSessionEditorStyles();
  const change = React.useCallback(
    (_: unknown, data: InputOnChangeData) => setReps(index, data.value),
    [setReps, index],
  );
  return (
    <Field
      label={strings.repsLabel}
      validationState={invalid ? 'error' : 'none'}
      {...(invalid && { validationMessage: strings.repsInvalid })}
    >
      <Input value={value} onChange={change} inputMode="numeric" className={classes.input} />
    </Field>
  );
}
