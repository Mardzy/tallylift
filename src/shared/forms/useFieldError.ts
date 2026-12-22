import type { FieldError } from 'react-hook-form';
import { formMessage } from './formMessage';
import type { FormMessageParams } from './strings';

/**
 * The `Field` props that show a form error (text in `validationMessage`, which Fluent announces as an alert) and
 * mark a required field.
 */
export function fieldErrorProps(error: FieldError | undefined, params?: FormMessageParams, required?: boolean) {
  const text = formMessage(error?.message ?? (error ? 'unknown' : undefined), params);
  const base =
    text === undefined
      ? { validationState: 'none' as const }
      : { validationState: 'error' as const, validationMessage: text };
  return required ? { ...base, required: true } : base;
}
