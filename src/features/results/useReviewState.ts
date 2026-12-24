// One review's state (#265): the review page's data, read from the store. The components only render it.
import { useQuery } from '@tanstack/react-query';
import { reviewPage } from '../../../lib/api';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { ReviewData } from '../../../lib/types';
import { dataKeys } from '../../data/hooks';
import { useSettingsStore } from '../../shared/settings';
import { totalSessions } from './reviewModel';

export interface ReviewStateProps {
  store: WritableStore;
  /** The review's id, as in `#/history/review/<id>`. */
  id: string;
}

/** What the read found: the page, no such review, or a review that does not build. */
type Found = { review: ReviewData } | { review: null };

export function useReviewState({ store, id }: ReviewStateProps) {
  // Under `data`, `review`, `<id>`, so a write to that review's file or to a log refetches it.
  const query = useQuery({
    queryKey: dataKeys.review(id),
    queryFn: async (): Promise<Found> => {
      const athlete = await store.defaultAthlete();
      const [logs, names, reviews] = await Promise.all([
        store.readLogs(athlete),
        store.readExerciseNames(),
        store.readReviews(athlete),
      ]);
      if (!Object.hasOwn(reviews, id)) return { review: null };
      return { review: reviewPage(logs, names, reviews, id) };
    },
  });
  const mirrored = useSettingsStore(s => s.leftHanded);
  const units = useSettingsStore(s => s.units);
  const review = query.data?.review ?? null;
  return {
    id,
    mirrored,
    units,
    loading: query.isLoading,
    error: query.error ? query.error.message : null,
    missing: query.data !== undefined && review === null,
    review,
    sessions: review ? totalSessions(review.weeks) : 0,
  };
}

export type ReviewState = ReturnType<typeof useReviewState>;
