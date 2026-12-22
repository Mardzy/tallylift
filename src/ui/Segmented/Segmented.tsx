import * as React from 'react';
import { SegmentedItem } from './SegmentedItem';
import { useSegmentedStyles } from './useSegmentedStyles.styles';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  /** Names the group for assistive technology. */
  label: string;
  /** The choices, in order. Each `value` is unique; `label` is the visible text. */
  options: readonly SegmentedOption<T>[];
  /** The `value` of the chosen option. A value matching no option leaves none chosen. */
  value: T;
  /** Called with the `value` of the option the user picks, by click, tap or arrow key. */
  onChange: (value: T) => void;
  /** Extra class for the group, joined last so it wins. */
  className?: string;
}

/** The step each arrow key takes along the options, before a right-to-left row flips left and right. */
const arrowStep: Record<string, 1 | -1> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * A choice of one among a few (planned for theme, units and filters in Settings and the wizard), as a row of
 * buttons that wraps. The chosen one is filled with the inverted colours.
 * It is a radiogroup: Tab reaches the chosen option only (the first when none is chosen), and the arrow keys
 * move to the next or previous option, wrapping, selecting it and focusing it together.
 */
export function Segmented<T extends string>({ label, options, value, onChange, className }: SegmentedProps<T>) {
  const classes = useSegmentedStyles({ className });
  const select = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const key = arrowStep[event.key];
      const from = options.findIndex(
        option => option.value === (event.target as HTMLElement).getAttribute('data-value'),
      );
      if (!key || from < 0) return;
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      const step = rtl && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') ? -key : key;
      const to = (from + step + options.length) % options.length;
      const next = options[to];
      if (!next) return;
      event.preventDefault();
      onChange(next.value);
      event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus();
    },
    [options, onChange],
  );
  const hasChecked = options.some(option => option.value === value);
  return (
    <div role="radiogroup" aria-label={label} className={classes.root} onKeyDown={select}>
      {options.map((option, index) => (
        <SegmentedItem
          key={option.value}
          value={option.value}
          label={option.label}
          checked={option.value === value}
          tabbable={hasChecked ? option.value === value : index === 0}
          checkedClassName={classes.checked}
          onSelect={onChange}
        />
      ))}
    </div>
  );
}
