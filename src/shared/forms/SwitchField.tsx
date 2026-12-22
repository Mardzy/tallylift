import * as React from 'react';
import { Controller, type FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import type { FormFieldProps } from './types';
import { SwitchFieldView } from './SwitchFieldView';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export type SwitchFieldProps<TValues extends FieldValues> = FormFieldProps<TValues>;

/** An on/off switch whose label is the field's label. The form holds a boolean. */
export function SwitchField<TValues extends FieldValues>({
  control,
  name,
  label,
  required,
  messageParams,
  className,
}: SwitchFieldProps<TValues>) {
  const classes = useFormFieldStyles(className);
  const render = React.useCallback(
    (args: Pick<FieldViewProps<TValues>, 'field' | 'fieldState'>) => (
      <SwitchFieldView
        {...args}
        label={label}
        required={required}
        messageParams={messageParams}
        className={classes.root}
      />
    ),
    [label, required, messageParams, classes.root],
  );
  return <Controller control={control} name={name} render={render} />;
}
