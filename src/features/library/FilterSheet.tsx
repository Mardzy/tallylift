import { Checkbox } from '@fluentui/react-components';
import { Button, SectionHeader, Sheet } from '../../ui';
import { FilterGroup } from './FilterGroup';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';
import { useLibraryStyles } from './useLibraryStyles.styles';

/** The Filter sheet: a bottom sheet under 600 px, a dialog from 600 px. */
export function FilterSheet() {
  const open = useLibraryContext(s => s.sheetOpen);
  const onOpenChange = useLibraryContext(s => s.onSheetChange);
  const closeSheet = useLibraryContext(s => s.closeSheet);
  const groups = useLibraryContext(s => s.groups);
  const count = useLibraryContext(s => s.shown.length);
  const archivedCount = useLibraryContext(s => s.archivedCount);
  const showArchived = useLibraryContext(s => s.showArchived);
  const onShowArchivedChange = useLibraryContext(s => s.onShowArchivedChange);
  const clear = useLibraryContext(s => s.clearFilters);
  const mirrored = useLibraryContext(s => s.mirrored);
  const classes = useLibraryStyles({ mirrored });
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={strings.filterTitle}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button appearance="primary" onClick={closeSheet}>
            {strings.showResults(count)}
          </Button>
        ),
        secondary: <Button onClick={clear}>{strings.clear}</Button>,
      }}
    >
      {groups.map(g => (
        <FilterGroup key={g.facet} facet={g.facet} options={g.options} />
      ))}
      {archivedCount > 0 && (
        <section className={classes.group}>
          <SectionHeader level={3}>{strings.archivedGroup}</SectionHeader>
          <Checkbox
            checked={showArchived}
            onChange={onShowArchivedChange}
            label={strings.showArchived(archivedCount)}
          />
        </section>
      )}
    </Sheet>
  );
}
