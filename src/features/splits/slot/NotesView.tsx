import { Field, Textarea, type TextareaOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { ControllerFieldState, ControllerRenderProps } from 'react-hook-form';
import { fieldErrorProps } from '../../../shared/forms';
import { slotStrings as strings } from '../strings';
import type { SlotValues } from './slotSchema';

export type NotesRender = { field: ControllerRenderProps<SlotValues, 'notes'>; fieldState: ControllerFieldState };

/** The notes text area, with its error. */
export function NotesView({ field, fieldState }: NotesRender) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: TextareaOnChangeData) => onChange(data.value), [onChange]);
  return (
    <Field label={strings.notes} {...fieldErrorProps(fieldState.error)}>
      <Textarea ref={ref} name={name} value={value} onChange={change} onBlur={onBlur} resize="vertical" rows={3} />
    </Field>
  );
}
