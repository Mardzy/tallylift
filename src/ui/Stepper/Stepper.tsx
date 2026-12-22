import { Field, SpinButton, Title2, type SpinButtonOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../Button';
import { useStepperStyles } from './useStepperStyles.styles';

export interface StepperProps {
  /** The field's label, which also names the number. */
  label: string;
  /** The current number. */
  value: number;
  /** Called with the new number, rounded to three decimals and kept between `min` and `max`. */
  onChange: (value: number) => void;
  /** Names of the two buttons, e.g. "Less weight" and "More weight". */
  decreaseLabel: string;
  increaseLabel: string;
  /** Glyphs for the buttons, usually a minus and a plus. */
  decreaseIcon: React.ReactElement;
  increaseIcon: React.ReactElement;
  /** What the buttons add or take away. Defaults to 1. */
  step?: number;
  /** The lowest number; the decrease button disables here. Defaults to 0. */
  min?: number;
  /** The highest number; the increase button disables here. Defaults to no limit. */
  max?: number;
  /** Left-handed mode: the buttons swap sides. */
  mirrored?: boolean;
  /** Extra class for the field, joined last so it wins. */
  className?: string;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * A typed number with a 48 px minus and plus either side. Value in the display face.
 * Planned for the Train entry and slot edit (see the components table in `docs/design/flows/foundations.md`).
 */
export function Stepper({
  label,
  value,
  onChange,
  decreaseLabel,
  increaseLabel,
  decreaseIcon,
  increaseIcon,
  step = 1,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  mirrored = false,
  className,
}: StepperProps) {
  const classes = useStepperStyles({ mirrored, className });
  const set = React.useCallback(
    (next: number) => onChange(clamp(Math.round(next * 1000) / 1000, min, max)),
    [onChange, min, max],
  );
  const typed = React.useCallback(
    (_: unknown, data: SpinButtonOnChangeData) => {
      const text = data.displayValue?.trim().replace(',', '.');
      if (text === '') return;
      const next = text === undefined ? data.value : Number(text);
      if (typeof next === 'number' && Number.isFinite(next)) set(next);
    },
    [set],
  );
  const decrease = React.useCallback(() => set(value - step), [set, value, step]);
  const increase = React.useCallback(() => set(value + step), [set, value, step]);
  return (
    <Field label={label} className={classes.field}>
      <div className={classes.row}>
        <Button aria-label={decreaseLabel} icon={decreaseIcon} disabled={value <= min} onClick={decrease} />
        <Title2 as="span" className={classes.value}>
          <SpinButton
            appearance="underline"
            value={value}
            step={step}
            min={min}
            max={max}
            onChange={typed}
            className={classes.spin}
            input={{ className: classes.input }}
          />
        </Title2>
        <Button aria-label={increaseLabel} icon={increaseIcon} disabled={value >= max} onClick={increase} />
      </div>
    </Field>
  );
}
