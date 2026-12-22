import * as React from 'react';
import { Controller, type FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import type { FormFieldProps } from './types';
import { NumberFieldView } from './NumberFieldView';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export interface NumberFieldProps<TValues extends FieldValues> extends FormFieldProps<TValues> {
  /** Shown after the number ("kg", "cm"). Text arrives from the caller's strings. */
  unit?: string;
}

/**
 * A number typed with a decimal comma or point, and its unit. The form holds the typed text; the schema reads it with
 * `parseNumber`, so "82,5" is never rewritten under the person's fingers.
 */
export function NumberField<TValues extends FieldValues>({
  control,
  name,
  label,
  required,
  messageParams,
  className,
  unit,
}: NumberFieldProps<TValues>) {
  const classes = useFormFieldStyles(className);
  const render = React.useCallback(
    (args: Pick<FieldViewProps<TValues>, 'field' | 'fieldState'>) => (
      <NumberFieldView
        {...args}
        label={label}
        required={required}
        messageParams={messageParams}
        className={classes.root}
        unit={unit}
      />
    ),
    [label, required, messageParams, classes.root, unit],
  );
  return <Controller control={control} name={name} render={render} />;
}
