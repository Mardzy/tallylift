import { Field, Textarea, type TextareaOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { ControllerFieldState, ControllerRenderProps } from 'react-hook-form';
import { fieldErrorProps } from '../../shared/forms';
import type { EditSplitValues } from './editSplitSchema';
import { strings } from './strings';

export type DescriptionRender = {
  field: ControllerRenderProps<EditSplitValues, 'description'>;
  fieldState: ControllerFieldState;
};

export function DescriptionView({ field, fieldState }: DescriptionRender) {
  const { ref, name, value, onChange, onBlur } = field;
  const change = React.useCallback((_: unknown, data: TextareaOnChangeData) => onChange(data.value), [onChange]);
  return (
    <Field label={strings.edit.description} {...fieldErrorProps(fieldState.error)}>
      <Textarea ref={ref} name={name} value={value} onChange={change} onBlur={onBlur} resize="vertical" rows={4} />
    </Field>
  );
}
