import { Caption1, Input, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { Button, EmptyState, SkeletonRows, TitleBar } from '../../ui';
import { AddGlyph } from './AddGlyph';
import { ExerciseList } from './ExerciseList';
import { FilterSheet } from './FilterSheet';
import { FilterTags } from './FilterTags';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';
import { useLibraryStyles } from './useLibraryStyles.styles';

const SKELETON_ROWS = 6;

/** The exercise library at #/exercises: search, Filter, the filters in use and the list. */
export function LibraryScreen({ className }: { className?: string }) {
  const mirrored = useLibraryContext(s => s.mirrored);
  const query = useLibraryContext(s => s.query);
  const onQueryChange = useLibraryContext(s => s.onQueryChange);
  const openSheet = useLibraryContext(s => s.openSheet);
  const back = useLibraryContext(s => s.back);
  const filterCount = useLibraryContext(s => s.filterCount);
  const loading = useLibraryContext(s => s.loading);
  const error = useLibraryContext(s => s.error);
  const shown = useLibraryContext(s => s.shown.length);
  const total = useLibraryContext(s => s.total);
  const clearAll = useLibraryContext(s => s.clearAll);
  const classes = useLibraryStyles({ mirrored, className });
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  const add = <Button as="a" href="#/exercises/new" appearance="subtle" aria-label={strings.add} icon={<AddGlyph />} />;
  return (
    <main>
      <TitleBar title={strings.title} mirrored={mirrored} actions={[add]} {...backProps} />
      <div className={classes.root}>
        <div className={classes.controls}>
          <Input
            type="search"
            aria-label={strings.searchLabel}
            placeholder={strings.searchPlaceholder}
            value={query}
            onChange={onQueryChange}
            className={classes.search}
          />
          <Button aria-haspopup="dialog" onClick={openSheet}>
            {filterCount > 0 ? strings.filterCount(filterCount) : strings.filter}
          </Button>
        </div>
        <FilterTags />
        {error !== null && (
          <MessageBar intent="error">
            <MessageBarBody>{strings.error(error)}</MessageBarBody>
          </MessageBar>
        )}
        {loading && <SkeletonRows count={SKELETON_ROWS} label={strings.loading} />}
        {!loading && error === null && (
          <>
            <Caption1 role="status">{strings.count({ shown, all: total })}</Caption1>
            {shown === 0 ? (
              <EmptyState
                title={strings.emptyTitle}
                text={strings.emptyText}
                action={<Button onClick={clearAll}>{strings.emptyAction}</Button>}
              />
            ) : (
              <ExerciseList />
            )}
          </>
        )}
      </div>
      <FilterSheet />
    </main>
  );
}
