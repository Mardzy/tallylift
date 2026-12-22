import { Tag, TagGroup } from '@fluentui/react-components';
import { capitalize } from './libraryFilter';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';
import { ARCHIVED_TAG, TAG_SEPARATOR } from './useLibraryState';

/** The filters in use, under the search box, each dismissible. */
export function FilterTags() {
  const active = useLibraryContext(s => s.active);
  const showArchived = useLibraryContext(s => s.showArchived);
  const dismissTag = useLibraryContext(s => s.dismissTag);
  if (active.length === 0 && !showArchived) return null;
  return (
    <TagGroup onDismiss={dismissTag} aria-label={strings.activeFilters}>
      {active.map(({ facet, value }) => (
        <Tag
          key={`${facet}${TAG_SEPARATOR}${value}`}
          value={`${facet}${TAG_SEPARATOR}${value}`}
          dismissible
          dismissIcon={{ 'aria-label': strings.removeFilter(capitalize(value)) }}
        >
          {capitalize(value)}
        </Tag>
      ))}
      {showArchived && (
        <Tag value={ARCHIVED_TAG} dismissible dismissIcon={{ 'aria-label': strings.removeFilter(strings.archivedTag) }}>
          {strings.archivedTag}
        </Tag>
      )}
    </TagGroup>
  );
}
