import { Combobox, Option, type OptionOnSelectData } from '@fluentui/react-components';
import * as React from 'react';
import type { DropdownOption } from './DropdownField';
import { searchOptions } from './searchOptions';
import { formStrings } from './strings';

/** The chevron only decorates the box (typing and the arrow keys open it): no role, no tab stop, hidden from assistive tech and not a 20 px tap target. */
const HIDDEN_ICON = {
  'aria-hidden': true,
  'aria-label': undefined,
  'aria-expanded': undefined,
  role: undefined,
  tabIndex: -1,
} as const;

export interface SearchSelectProps {
  options: readonly DropdownOption[];
  /** The chosen option's value, or "" for none. */
  value: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  className?: string;
  onBlur?: () => void;
  ref?: React.Ref<HTMLInputElement>;
}

/** A single-choice list you search by typing: for long lists, where scrolling a menu of hundreds is no way to find one. */
export function SearchSelect({ options, value, onSelect, placeholder, className, onBlur, ref }: SearchSelectProps) {
  const [query, setQuery] = React.useState<string | null>(null);
  const selected = options.find(o => o.value === value);
  const { shown, more } = React.useMemo(() => searchOptions(options, query ?? ''), [options, query]);
  const change = React.useCallback((e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value), []);
  const select = React.useCallback(
    (_: unknown, data: OptionOnSelectData) => {
      setQuery(null);
      onSelect(data.optionValue ?? '');
    },
    [onSelect],
  );
  const leave = React.useCallback(() => {
    setQuery(null);
    onBlur?.();
  }, [onBlur]);
  return (
    <Combobox
      input={{ ref }}
      {...(className ? { className } : {})}
      {...(placeholder ? { placeholder } : {})}
      value={query ?? selected?.label ?? ''}
      selectedOptions={selected ? [selected.value] : []}
      expandIcon={HIDDEN_ICON}
      onChange={change}
      onOptionSelect={select}
      onBlur={leave}
    >
      {shown.map(o => (
        <Option key={o.value} value={o.value}>
          {o.label}
        </Option>
      ))}
      {more && (
        <Option key="__more" value="" disabled>
          {formStrings.searchMore}
        </Option>
      )}
    </Combobox>
  );
}
