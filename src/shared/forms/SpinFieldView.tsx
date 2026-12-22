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
  required,
  messageParams,
  className,
  step,
  min,
  max,
}: SpinFieldViewProps<TValues>) {
  const { ref, name, value, onChange, onBlur } = field;
  const current = typeof value === 'number' ? value : null;
  // What the person typed, kept while it still reads as the form's number, so "62,5" is not rewritten as "62.5".
  const [typed, setTyped] = React.useState<string | undefined>(undefined);
  const change = React.useCallback(
    (_: unknown, data: SpinButtonOnChangeData) => {
      setTyped(data.displayValue);
      onChange(data.displayValue === undefined ? (data.value ?? null) : parseNumber(data.displayValue));
    },
    [onChange],
  );
  const displayValue = typed !== undefined && parseNumber(typed) === current ? typed : undefined;
  return (
    <Field label={label} className={className} {...fieldErrorProps(fieldState.error, messageParams, required)}>
      <SpinButton
        ref={ref}
        name={name}
        value={current}
        {...(displayValue === undefined ? {} : { displayValue })}
        onChange={change}
        onBlur={onBlur}
        {...(step === undefined ? {} : { step })}
        {...(min === undefined ? {} : { min })}
        {...(max === undefined ? {} : { max })}
      />
    </Field>
  );
}
