import { Dropdown, Field, Option, type OptionOnSelectData } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FieldViewProps } from './types';
import { fieldErrorProps } from './useFieldError';
import type { DropdownOption } from './DropdownField';

export interface DropdownFieldViewProps<TValues extends FieldValues> extends FieldViewProps<TValues> {
  options: readonly DropdownOption[];
}

export function DropdownFieldView<TValues extends FieldValues>({
  field,
  fieldState,
  label,
  required,
  messageParams,
  className,
  options,
}: DropdownFieldViewProps<TValues>) {
  const { ref, value, onChange, onBlur } = field;
  const select = React.useCallback(
    (_: unknown, data: OptionOnSelectData) => onChange(data.optionValue ?? ''),
    [onChange],
  );
  const selected = options.find(o => o.value === value);
  return (
    <Field label={label} className={className} {...fieldErrorProps(fieldState.error, messageParams, required)}>
      <Dropdown
        ref={ref}
        value={selected?.label ?? ''}
        selectedOptions={selected ? [selected.value] : []}
        onOptionSelect={select}
        onBlur={onBlur}
      >
        {options.map(o => (
          <Option key={o.value} value={o.value}>
            {o.label}
          </Option>
        ))}
      </Dropdown>
    </Field>
  );
}
