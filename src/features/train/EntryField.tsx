import { Field, Input, Title2, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { Button, PRIMARY_ACTION_ATTRIBUTE } from '../../ui';
import { bumpValue } from './entry';
import { MinusIcon } from './MinusIcon';
import { PlusIcon } from './PlusIcon';
import { useEntryFieldStyles } from './useEntryFieldStyles.styles';

export interface EntryFieldProps {
  label: string;
  /** What is typed: text, because a weight may be "BW+10" or "62,5". */
  value: string;
  onChange: (value: string) => void;
  step: number;
  inputMode: 'decimal' | 'numeric';
  /** Names of the minus and plus buttons. */
  decreaseLabel: string;
  increaseLabel: string;
  /** Left-handed mode: the buttons swap sides. */
  mirrored: boolean;
  /** Enter in the field, as in a form's last field. */
  onEnter?: () => void;
  /** Why the value is wrong, shown under the field and announced; absent when it is fine. */
  error?: string | undefined;
  className?: string;
}

/**
 * A typed weight or rep count with a 48 px minus and plus either side. Text, not a number, so bodyweight loads
 * (BW, BW+10) and an empty field can be typed; `ui/Stepper` takes only numbers.
 */
export function EntryField(props: EntryFieldProps) {
  const { label, value, onChange, step, inputMode, decreaseLabel, increaseLabel, mirrored, onEnter } = props;
  const classes = useEntryFieldStyles({ mirrored, className: props.className });
  const less = React.useCallback(() => onChange(bumpValue(value, -step)), [onChange, value, step]);
  const more = React.useCallback(() => onChange(bumpValue(value, step)), [onChange, value, step]);
  const typed = React.useCallback((_: unknown, data: InputOnChangeData) => onChange(data.value), [onChange]);
  const keyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      // Enter that confirms an IME candidate is not a submit.
      if (event.key === 'Enter' && onEnter && !event.nativeEvent.isComposing) {
        event.preventDefault();
        onEnter();
      }
    },
    [onEnter],
  );
  return (
    <Field
      label={label}
      className={classes.root}
      {...(props.error && { validationState: 'error' as const, validationMessage: props.error })}
    >
      {/* The AI coach's button fades while the stepper is under it: it would cover the minus and plus. */}
      <div className={classes.row} {...{ [PRIMARY_ACTION_ATTRIBUTE]: '' }}>
        <Button aria-label={decreaseLabel} icon={<MinusIcon />} onClick={less} />
        <Title2 as="span" className={classes.value}>
          <Input
            appearance="underline"
            inputMode={inputMode}
            value={value}
            onChange={typed}
            input={{ className: classes.input, 'aria-label': label }}
            onKeyDown={keyDown}
          />
        </Title2>
        <Button aria-label={increaseLabel} icon={<PlusIcon />} onClick={more} />
      </div>
    </Field>
  );
}
