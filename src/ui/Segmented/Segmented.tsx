import { useArrowNavigationGroup } from '@fluentui/react-components';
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
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** +1 for the keys that move to the next option, -1 for the previous. */
const arrowDirection: Record<string, 1 | -1> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** A choice of one among a few, as a row of buttons that wraps. Arrow keys move focus and select, as a radiogroup does. The chosen one is filled with the inverted colours. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: SegmentedProps<T>) {
  const classes = useSegmentedStyles({ className });
  const arrows = useArrowNavigationGroup({ axis: 'horizontal', circular: true });
  const select = React.useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      const direction = arrowDirection[event.key];
      const from = options.findIndex(
        option => option.value === (event.target as HTMLElement).getAttribute('data-value'),
      );
      if (!direction || from < 0) return;
      const next = options[(from + direction + options.length) % options.length];
      if (next) onChange(next.value);
    },
    [options, onChange],
  );
  return (
    <div role="radiogroup" aria-label={label} className={classes.root} onKeyDown={select} {...arrows}>
      {options.map(option => (
        <SegmentedItem
          key={option.value}
          value={option.value}
          label={option.label}
          checked={option.value === value}
          checkedClassName={classes.checked}
          onSelect={onChange}
        />
      ))}
    </div>
  );
}
