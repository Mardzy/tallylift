import { Field, SpinButton, type SpinButtonOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import { fieldErrorProps } from './useFieldError';
import { parseNumber } from './parseNumber';

export interface SpinFieldViewProps<TValues extends FieldValues> extends FieldViewProps<TValues> {
  step: number | undefined;
  min: number | undefined;
  max: number | undefined;
}

export function SpinFieldView<TValues extends FieldValues>({
  field,
  fieldState,
  label,
  messageParams,
  className,
  step,
  min,
  max,
}: SpinFieldViewProps<TValues>) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback(
    (_: unknown, data: SpinButtonOnChangeData) =>
      onChange(data.displayValue === undefined ? (data.value ?? null) : parseNumber(data.displayValue)),
    [onChange],
  );
  return (
    <Field label={label} className={className} {...fieldErrorProps(fieldState.error, messageParams)}>
      <SpinButton
        ref={ref}
        name={name}
        value={typeof value === 'number' ? value : null}
        onChange={change}
        onBlur={onBlur}
        {...(step === undefined ? {} : { step })}
        {...(min === undefined ? {} : { min })}
        {...(max === undefined ? {} : { max })}
      />
    </Field>
  );
}
