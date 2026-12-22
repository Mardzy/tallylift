import { Field, Switch, type SwitchOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import { fieldErrorProps } from './useFieldError';

export function SwitchFieldView<TValues extends FieldValues>({
  field,
  fieldState,
  label,
  required,
  messageParams,
  className,
}: FieldViewProps<TValues>) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: SwitchOnChangeData) => onChange(data.checked), [onChange]);
  return (
    <Field className={className} {...fieldErrorProps(fieldState.error, messageParams, required)}>
      <Switch ref={ref} name={name} label={label} checked={value === true} onChange={change} onBlur={onBlur} />
    </Field>
  );
}
