// Results' state (#264): the logged days and the reviews, the picked day and the width. The components only render it.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
import { todayIso } from '../../../lib/dates';
import { breakpointLarge, useMediaQuery } from '../../ui';
import { useSettingsStore } from '../../shared/settings';
import {
  MONTHS_PER_PAGE,
  REVIEWS_PER_PAGE,
  groupByMonth,
  newestFirst,
  visibleMonths,
  visibleReviews,
} from './resultsModel';
import type { ProgressView } from './useProgressState';

export interface ResultsStateProps {
  store: WritableStore;
  /** The picked day (ISO), or null at #/history. */
  day: string | null;
  /** Where Back goes from a picked day, or null. */
  back: string | null;
  /** The picked review's id, or null. A day and a review are never picked together. */
  review?: string | null;
  /** The picked page of records or weekly sets. Never picked with a day or a review. */
  progress?: ProgressView | null;
  /** That page. */
  renderProgress?: (view: ProgressView) => React.ReactNode;
  /** The day screen, passed in by the app: Results can't import Train. */
  renderDay: (day: string) => React.ReactNode;
  /** The review page of an id. */
  renderReview?: (id: string) => React.ReactNode;
}

export function useResultsState({ store, day, back, renderDay, ...rest }: ResultsStateProps) {
  const { review = null, renderReview, progress = null, renderProgress } = rest;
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
  const allMonths = React.useMemo(() => groupByMonth(logs.data ?? {}, todayIso()), [logs.data]);
  const [shown, setShown] = React.useState(MONTHS_PER_PAGE);
  const months = React.useMemo(() => visibleMonths(allMonths, shown, day), [allMonths, shown, day]);
  const drawnMonths = months.length;
  // Grow from what is drawn, not from `shown`: a deep link may already draw more than `shown`.
  const showEarlier = React.useCallback(() => setShown(drawnMonths + MONTHS_PER_PAGE), [drawnMonths]);
  const allReviewIds = React.useMemo(() => newestFirst(Object.keys(reviews.data ?? {}).sort()), [reviews.data]);
  const [reviewsShown, setReviewsShown] = React.useState(REVIEWS_PER_PAGE);
  const reviewIds = React.useMemo(
    () => visibleReviews(allReviewIds, reviewsShown, review),
    [allReviewIds, reviewsShown, review],
  );
  const drawnReviews = reviewIds.length;
  const showEarlierReviews = React.useCallback(() => setReviewsShown(drawnReviews + REVIEWS_PER_PAGE), [drawnReviews]);
  const failure = logs.error ?? reviews.error;
  return {
    loading: logs.isLoading || reviews.isLoading,
    error: failure ? failure.message : null,
    mirrored,
    wide,
    day,
    back,
    review,
    renderDay,
    renderReview,
    progress,
    renderProgress,
    /** True once any set is logged. */
    logged: allMonths.some(m => m.days.some(d => d.sets > 0)),
    months,
    /** True while older months are not drawn yet. */
    monthTotal: allMonths.length,
    hasEarlier: months.length < allMonths.length,
    showEarlier,
    reviewIds,
    /** True while older reviews are not drawn yet. */
    reviewTotal: allReviewIds.length,
    hasEarlierReviews: reviewIds.length < allReviewIds.length,
    showEarlierReviews,
    empty: allMonths.length === 0 && allReviewIds.length === 0,
  };
}

export type ResultsState = ReturnType<typeof useResultsState>;
