import { useArrowNavigationGroup } from '@fluentui/react-components';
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

/** A choice of one among a few, as a row of buttons that wraps. The chosen one is filled with the inverted colours. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: SegmentedProps<T>) {
  const classes = useSegmentedStyles({ className });
  const arrows = useArrowNavigationGroup({ axis: 'horizontal', circular: true });
  return (
    <div role="radiogroup" aria-label={label} className={classes.root} {...arrows}>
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
