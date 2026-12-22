import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { ReviewState } from './useReviewState';

const ReviewContext = createContext<ReviewState | undefined>(undefined);

export const ReviewProvider = ReviewContext.Provider;

/** One slice of the review's state. Throws outside its provider: that is a bug. */
export function useReviewContext<T>(selector: (value: ReviewState) => T): T {
  return useContextSelector(ReviewContext, value => {
    if (!value) throw new Error('wrap the review in <ReviewProvider>');
    return selector(value);
  });
}
