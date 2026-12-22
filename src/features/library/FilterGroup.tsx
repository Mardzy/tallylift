import { SectionHeader } from '../../ui';
import { FilterOption } from './FilterOption';
import type { Facet } from './libraryFilter';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';
import { useLibraryStyles } from './useLibraryStyles.styles';

/** One facet of the Filter sheet: its heading and a checkbox per value with its count. */
export function FilterGroup({ facet, options }: { facet: Facet; options: [string, number][] }) {
  const mirrored = useLibraryContext(s => s.mirrored);
  const classes = useLibraryStyles({ mirrored });
  return (
    <section className={classes.group}>
      <SectionHeader level={3}>{strings.facets[facet]}</SectionHeader>
      {options.map(([value, count]) => (
        <FilterOption key={value} facet={facet} value={value} count={count} />
      ))}
    </section>
  );
}
