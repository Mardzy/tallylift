import { ReviewProvider } from './reviewContext';
import { ReviewScreen } from './ReviewScreen';
import { useReviewState, type ReviewStateProps } from './useReviewState';

/** Builds one review's state and hands it to the page. */
export function ReviewContainer(props: ReviewStateProps) {
  const state = useReviewState(props);
  return (
    <ReviewProvider value={state}>
      <ReviewScreen />
    </ReviewProvider>
  );
}
