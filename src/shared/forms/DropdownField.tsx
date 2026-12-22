import * as React from 'react';
import { Controller, type FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import type { FormFieldProps } from './types';
import { DropdownFieldView } from './DropdownFieldView';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export interface DropdownOption {
  value: string;
  label: string;
}

export interface DropdownFieldProps<TValues extends FieldValues> extends FormFieldProps<TValues> {
  options: readonly DropdownOption[];
}

/** A single-choice list. The form holds the chosen option's `value`. */
export function DropdownField<TValues extends FieldValues>({
  control,
  name,
  label,
  required,
  messageParams,
  className,
  options,
}: DropdownFieldProps<TValues>) {
  const classes = useFormFieldStyles(className);
  const render = React.useCallback(
    (args: Pick<FieldViewProps<TValues>, 'field' | 'fieldState'>) => (
      <DropdownFieldView
        {...args}
        label={label}
        required={required}
        messageParams={messageParams}
        className={classes.root}
        options={options}
      />
    ),
    [label, required, messageParams, classes.root, options],
  );
  return <Controller control={control} name={name} render={render} />;
}
