import * as React from 'react';
import { Controller, type FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import type { FormFieldProps } from './types';
import { SpinFieldView } from './SpinFieldView';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export interface SpinFieldProps<TValues extends FieldValues> extends FormFieldProps<TValues> {
  step?: number;
  min?: number;
  max?: number;
}

/** A stepped spin button. The form holds a number, or null while the box is empty or unreadable. */
export function SpinField<TValues extends FieldValues>({
  control,
  name,
  label,
  messageParams,
  className,
  step,
  min,
  max,
}: SpinFieldProps<TValues>) {
  const classes = useFormFieldStyles(className);
  const render = React.useCallback(
    (args: Pick<FieldViewProps<TValues>, 'field' | 'fieldState'>) => (
      <SpinFieldView
        {...args}
        label={label}
        messageParams={messageParams}
        className={classes.root}
        step={step}
        min={min}
        max={max}
      />
    ),
    [label, messageParams, classes.root, step, min, max],
  );
  return <Controller control={control} name={name} render={render} />;
}
