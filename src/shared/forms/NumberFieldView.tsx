import { Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import { fieldErrorProps } from './useFieldError';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export interface NumberFieldViewProps<TValues extends FieldValues> extends FieldViewProps<TValues> {
  unit: string | undefined;
}

export function NumberFieldView<TValues extends FieldValues>({
  field,
  fieldState,
  label,
  required,
  messageParams,
  className,
  unit,
}: NumberFieldViewProps<TValues>) {
  const classes = useFormFieldStyles();
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => onChange(data.value), [onChange]);
  return (
    <Field label={label} className={className} {...fieldErrorProps(fieldState.error, messageParams, required)}>
      <Input
        ref={ref}
        name={name}
        inputMode="decimal"
        value={typeof value === 'string' ? value : ''}
        onChange={change}
        onBlur={onBlur}
        {...(unit ? { contentAfter: <span className={classes.unit}>{unit}</span> } : {})}
      />
    </Field>
  );
}
