import { Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import { fieldErrorProps } from './useFieldError';

export interface TextFieldViewProps<TValues extends FieldValues> extends FieldViewProps<TValues> {
  placeholder: string | undefined;
  autoComplete: string | undefined;
}

export function TextFieldView<TValues extends FieldValues>({
  field,
  fieldState,
  label,
  required,
  messageParams,
  className,
  placeholder,
  autoComplete,
}: TextFieldViewProps<TValues>) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => onChange(data.value), [onChange]);
  return (
    <Field label={label} className={className} {...fieldErrorProps(fieldState.error, messageParams, required)}>
      <Input
        ref={ref}
        name={name}
        value={typeof value === 'string' ? value : ''}
        onChange={change}
        onBlur={onBlur}
        {...(placeholder === undefined ? {} : { placeholder })}
        {...(autoComplete === undefined ? {} : { autoComplete })}
      />
    </Field>
  );
}
