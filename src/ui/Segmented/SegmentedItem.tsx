import * as React from 'react';
import { Button } from '../Button';

export interface SegmentedItemProps<T extends string> {
  value: T;
  label: string;
  checked: boolean;
  checkedClassName: string;
  onSelect: (value: T) => void;
}

/** One option: a radio that looks like a button. */
export function SegmentedItem<T extends string>({
  value,
  label,
  checked,
  checkedClassName,
  onSelect,
}: SegmentedItemProps<T>) {
  const select = React.useCallback(() => onSelect(value), [onSelect, value]);
  return (
    <Button
      role="radio"
      aria-checked={checked}
      data-value={value}
      tabIndex={checked ? 0 : -1}
      appearance="outline"
      className={checked ? checkedClassName : undefined}
      onClick={select}
    >
      {label}
    </Button>
  );
}
