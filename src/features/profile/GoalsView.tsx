import { Field, Textarea, type TextareaOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { ControllerFieldState, ControllerRenderProps } from 'react-hook-form';
import { fieldErrorProps } from '../../shared/forms';
import type { ProfileFormValues } from './profileForm';
import { strings } from './strings';

export type GoalsRender = {
  field: ControllerRenderProps<ProfileFormValues, 'goals'>;
  fieldState: ControllerFieldState;
};

export function GoalsView({ field, fieldState }: GoalsRender) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: TextareaOnChangeData) => onChange(data.value), [onChange]);
  return (
    <Field label={strings.edit.goals} {...fieldErrorProps(fieldState.error)}>
      <Textarea ref={ref} name={name} value={value} onChange={change} onBlur={onBlur} resize="vertical" rows={4} />
    </Field>
  );
}
