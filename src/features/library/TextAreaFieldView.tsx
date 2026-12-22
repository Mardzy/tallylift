import { Field, Textarea, type TextareaOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { ControllerFieldState, ControllerRenderProps } from 'react-hook-form';
import type { ExerciseFormValues } from './exerciseForm';

const ROWS = 3;

export interface TextAreaRender {
  field: ControllerRenderProps<ExerciseFormValues, 'description' | 'cues' | 'links'>;
  fieldState: ControllerFieldState;
}

/** The error is the line's own sentence (a bad link names itself), so it shows as it is. */
export function TextAreaFieldView({
  field,
  fieldState,
  label,
  hint,
}: TextAreaRender & { label: string; hint: string }) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: TextareaOnChangeData) => onChange(data.value), [onChange]);
  const error = fieldState.error?.message;
  return (
    <Field
      label={label}
      hint={hint}
      validationState={error ? 'error' : 'none'}
      {...(error ? { validationMessage: error } : {})}
    >
      <Textarea ref={ref} name={name} value={value} onChange={change} onBlur={onBlur} resize="vertical" rows={ROWS} />
    </Field>
  );
}
