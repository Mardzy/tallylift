import { Field, Input, type FieldProps, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import { fieldErrorProps } from './useFieldError';

export interface TextFieldViewProps<TValues extends FieldValues> extends FieldViewProps<TValues> {
  placeholder: string | undefined;
  autoComplete: string | undefined;
  /** The input type; `password` hides what is typed. */
  type: 'text' | 'password' | undefined;
  /** Help under the field, such as where to get a token. */
  hint: FieldProps['hint'];
  /** Something to type exactly, such as a repository or a token: no capitals, correction or spell check. */
  literal: boolean | undefined;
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
  type,
  hint,
  literal,
}: TextFieldViewProps<TValues>) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => onChange(data.value), [onChange]);
  return (
    <Field
      label={label}
      className={className}
      {...(hint === undefined ? {} : { hint })}
      {...fieldErrorProps(fieldState.error, messageParams, required)}
    >
      <Input
        ref={ref}
        name={name}
        value={typeof value === 'string' ? value : ''}
        onChange={change}
        onBlur={onBlur}
        {...(placeholder === undefined ? {} : { placeholder })}
        {...(autoComplete === undefined ? {} : { autoComplete })}
        {...(type === undefined ? {} : { type })}
        {...(literal ? { autoCapitalize: 'off', autoCorrect: 'off', spellCheck: false } : {})}
      />
    </Field>
  );
}
