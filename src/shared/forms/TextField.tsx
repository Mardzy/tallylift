import * as React from 'react';
import { Controller, type FieldValues } from 'react-hook-form';
import type { FormFieldProps } from './types';
import type { FieldViewProps } from './types';
import { TextFieldView } from './TextFieldView';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export interface TextFieldProps<TValues extends FieldValues> extends FormFieldProps<TValues> {
  placeholder?: string;
  autoComplete?: string;
}

/** A text box bound to the form, with its error shown under the label. */
export function TextField<TValues extends FieldValues>({
  control,
  name,
  label,
  required,
  messageParams,
  className,
  placeholder,
  autoComplete,
}: TextFieldProps<TValues>) {
  const classes = useFormFieldStyles(className);
  const render = React.useCallback(
    (args: Pick<FieldViewProps<TValues>, 'field' | 'fieldState'>) => (
      <TextFieldView
        {...args}
        label={label}
        required={required}
        messageParams={messageParams}
        className={classes.root}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
    ),
    [label, required, messageParams, classes.root, placeholder, autoComplete],
  );
  return <Controller control={control} name={name} render={render} />;
}
