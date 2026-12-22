import { Checkbox } from '@fluentui/react-components';
import * as React from 'react';
import { capitalize, type Facet } from './libraryFilter';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';

/** One value of a facet, as a checkbox with its count. */
export function FilterOption({ facet, value, count }: { facet: Facet; value: string; count: number }) {
  const checked = useLibraryContext(s => s.picked[facet].includes(value));
  const toggle = useLibraryContext(s => s.toggle);
  const onChange = React.useCallback(() => toggle(facet, value), [toggle, facet, value]);
  return (
    <Checkbox checked={checked} onChange={onChange} label={strings.option({ value: capitalize(value), n: count })} />
  );
}
