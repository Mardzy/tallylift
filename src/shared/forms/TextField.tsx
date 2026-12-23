import type { FieldProps } from '@fluentui/react-components';
import * as React from 'react';
import { Controller, type FieldValues } from 'react-hook-form';
import type { FormFieldProps } from './types';
import type { FieldViewProps } from './types';
import { TextFieldView } from './TextFieldView';
import { useFormFieldStyles } from './useFormFieldStyles.styles';

export interface TextFieldProps<TValues extends FieldValues> extends FormFieldProps<TValues> {
  placeholder?: string;
  autoComplete?: string;
  /** `password` hides what is typed. */
  type?: 'text' | 'password';
  /** Help under the field. */
  hint?: FieldProps['hint'];
  /** Something to type exactly: no capitals, autocorrect or spell check. */
  literal?: boolean;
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
  type,
  hint,
  literal,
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
        type={type}
        hint={hint}
        literal={literal}
      />
    ),
    [label, required, messageParams, classes.root, placeholder, autoComplete, type, hint, literal],
  );
  return <Controller control={control} name={name} render={render} />;
}
