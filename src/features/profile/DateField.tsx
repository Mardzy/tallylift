import { Input } from '@fluentui/react-components';
import * as React from 'react';
import type { FieldValues } from 'react-hook-form';
import { todayIso, parseDateInput } from '../../../lib/dates';
import { TextField, type FormFieldProps } from '../../shared/forms';
import { Button } from '../../ui';
import { strings } from './strings';
import { useDatePickerState } from './useDatePickerState';
import { useDateFieldStyles } from './useDateFieldStyles.styles';

export interface DateFieldProps<TValues extends FieldValues> extends FormFieldProps<TValues> {
  /** The typed date, to start the picker on it. */
  value: string;
  /** The date picked on the device, as yyyy-mm-dd. */
  onPick: (iso: string) => void;
  /** What the Pick button is called for assistive technology. */
  pickLabel: string;
}

/** A yyyy-mm-dd text box with a Pick button that opens the device's date picker. */
export function DateField<TValues extends FieldValues>({
  value,
  onPick,
  pickLabel,
  className,
  ...field
}: DateFieldProps<TValues>) {
  const classes = useDateFieldStyles({ className });
  const { picker, open } = useDatePickerState();
  const picked = React.useCallback((_: unknown, data: { value: string }) => data.value && onPick(data.value), [onPick]);
  return (
    <div className={classes.root}>
      <TextField {...field} className={classes.field} placeholder={strings.edit.datePlaceholder} />
      <Button className={classes.pick} aria-label={pickLabel} onClick={open}>
        {strings.edit.pick}
      </Button>
      <Input
        input={{ ref: picker }}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        max={todayIso()}
        value={parseDateInput(value) ?? ''}
        onChange={picked}
        className={classes.native}
      />
    </div>
  );
}
