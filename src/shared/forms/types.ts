import type { Control, ControllerFieldState, ControllerRenderProps, FieldPath, FieldValues } from 'react-hook-form';
import type { FormMessageParams } from './strings';

/** What every wrapper takes: the form's `control`, the field's `name`, and its label. */
export interface FormFieldProps<TValues extends FieldValues> {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  label: string;
  /** Marks the field as required for everyone, including screen readers. */
  required?: boolean;
  /** Values for an error text, such as the allowed range. */
  messageParams?: FormMessageParams;
  className?: string;
}

/** What `Controller` hands its render function, plus what every field view shows around the control. */
export interface FieldViewProps<TValues extends FieldValues> {
  field: ControllerRenderProps<TValues>;
  fieldState: ControllerFieldState;
  label: string;
  required: boolean | undefined;
  messageParams: FormMessageParams | undefined;
  className: string;
}
