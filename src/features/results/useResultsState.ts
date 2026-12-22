// Results' state (#264): the logged days and the reviews, the picked day and the width. The components only render it.
import { useQuery } from '@tanstack/react-query';
import type * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
import { breakpointLarge, useMediaQuery } from '../../ui';
import { useSettingsStore } from '../../shared/settings';
import { groupByMonth, newestFirst } from './resultsModel';

export interface ResultsStateProps {
  store: WritableStore;
  /** The picked day (ISO), or null at #/history. */
  day: string | null;
  /** Where Back goes from a picked day, or null. */
  back: string | null;
  /** The day screen, passed in by the app: Results can't import Train. */
  renderDay: (day: string) => React.ReactNode;
}

export function useResultsState({ store, day, back, renderDay }: ResultsStateProps) {
  // Starts with `data`, so a write to a log refetches it.
  const logs = useQuery({
    queryKey: ['data', 'results'],
    queryFn: async () => store.defaultAthlete().then(a => store.readLogs(a)),
  });
  // Starts with `data`, `index`, so a written review refetches it, like the review list.
  const reviews = useQuery({
    queryKey: ['data', 'index', 'results-reviews'],
    queryFn: async () => store.defaultAthlete().then(a => store.readReviews(a)),
  });
  const mirrored = useSettingsStore(s => s.leftHanded);
  const wide = useMediaQuery(`(min-width: ${breakpointLarge})`);
  const months = groupByMonth(logs.data ?? {});
  const reviewIds = newestFirst(Object.keys(reviews.data ?? {}).sort());
  const failure = logs.error ?? reviews.error;
  return {
    loading: logs.isLoading || reviews.isLoading,
    error: failure ? failure.message : null,
    mirrored,
    wide,
    day,
    back,
    renderDay,
    months,
    reviewIds,
    empty: months.length === 0 && reviewIds.length === 0,
  };
}

export type ResultsState = ReturnType<typeof useResultsState>;
