// The exercise list's state (#210): the data, the search, the picked filters and the sheet. The components only render it.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { ExerciseNames } from '../../../lib/types';
import { breakpointLarge, useMediaQuery } from '../../ui';
import { useSettingsStore } from '../../shared/settings';
import {
  FACETS,
  activeOf,
  emptyPicked,
  entriesOf,
  optionsOf,
  passes,
  toggleValue,
  type Facet,
  type Picked,
} from './libraryFilter';

export const ARCHIVED_TAG = 'archived';
export const TAG_SEPARATOR = '\u0000';

export interface LibraryData {
  names: ExerciseNames;
  /** Days each exercise was logged on, by id. */
  loggedDays: Record<string, number>;
}

export interface LibraryStateProps {
  store: WritableStore;
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
  /** The picked exercise at #/exercises/:id, or null at #/exercises. */
  id?: string | null;
}

export function useLibraryState({ store, back, id = null }: LibraryStateProps) {
  // Starts with `data`, so a write to a log or the exercises refetches it.
  const data = useQuery({
    queryKey: ['data', 'library'],
    queryFn: async (): Promise<LibraryData> => {
      const [logs, names] = await Promise.all([
        store.defaultAthlete().then(a => store.readLogs(a)),
        store.readExerciseNames(),
      ]);
      const loggedDays: Record<string, number> = {};
      for (const log of Object.values(logs)) {
        for (const exerciseId of new Set(log.actual.map(a => a.exercise)))
          loggedDays[exerciseId] = (loggedDays[exerciseId] ?? 0) + 1;
      }
      return { names, loggedDays };
    },
  });
  const mirrored = useSettingsStore(s => s.leftHanded);
  const wide = useMediaQuery(`(min-width: ${breakpointLarge})`);
  const [query, setQuery] = React.useState('');
  const [picked, setPicked] = React.useState<Picked>(emptyPicked);
  const [showArchived, setShowArchived] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const everything = React.useMemo(() => entriesOf(data.data?.names ?? {}), [data.data]);
  const archivedCount = everything.filter(x => x.e.archived).length;
  const all = React.useMemo(() => everything.filter(x => showArchived || !x.e.archived), [everything, showArchived]);
  const shown = React.useMemo(() => all.filter(x => passes(x, query, picked)), [all, query, picked]);
  const active = activeOf(picked);
  const groups = FACETS.map(facet => ({ facet, options: optionsOf(all, facet, query, picked) }));

  const toggle = (facet: Facet, value: string) => setPicked(p => toggleValue(p, facet, value));
  const clearFilters = () => {
    setPicked(emptyPicked());
    setShowArchived(false);
  };
  const clearAll = () => {
    setQuery('');
    clearFilters();
  };
  const onQueryChange = (_: unknown, d: { value: string }) => setQuery(d.value);
  const openSheet = () => setSheetOpen(true);
  const closeSheet = () => setSheetOpen(false);
  const onSheetChange = (open: boolean) => setSheetOpen(open);
  const onShowArchivedChange = (_: unknown, d: { checked: boolean | 'mixed' }) => setShowArchived(d.checked === true);
  /** A tag's value is "facet", a NUL and the value; "archived" is the Archived tag. */
  const dismissTag = (_: unknown, d: { value: string }) => {
    if (d.value === ARCHIVED_TAG) setShowArchived(false);
    else {
      const [facet, value] = d.value.split(TAG_SEPARATOR) as [Facet, string];
      toggle(facet, value);
    }
  };
  return {
    loading: data.isLoading,
    error: data.error ? data.error.message : null,
    mirrored,
    wide,
    store,
    id,
    back,
    query,
    onQueryChange,
    shown,
    total: all.length,
    loggedDays: data.data?.loggedDays ?? {},
    active,
    filterCount: active.length + (showArchived ? 1 : 0),
    groups,
    picked,
    toggle,
    archivedCount,
    showArchived,
    onShowArchivedChange,
    dismissTag,
    clearFilters,
    clearAll,
    sheetOpen,
    openSheet,
    closeSheet,
    onSheetChange,
  };
}

export type LibraryState = ReturnType<typeof useLibraryState>;
