import * as React from 'react';
import type { Route, RouteContext } from '../../routes';
import { ProgressContainer } from './ProgressContainer';
import { ResultsContainer } from './ResultsContainer';
import { ReviewContainer } from './ReviewContainer';
import type { ProgressView } from './useProgressState';

/** The screen of one logged day: Train's, which Results can't import, so `src/app/` passes it in. */
export type RenderDay = (day: string, context: RouteContext) => React.ReactNode;

interface ResultsRouteProps {
  context: RouteContext;
  day: string | null;
  review?: string | null;
  progress?: ProgressView | null;
  renderDay: RenderDay;
}

/** Results with its day slot bound to the route's context. */
function ResultsRoute({ context, day, review = null, progress = null, renderDay }: ResultsRouteProps) {
  const slot = React.useCallback((picked: string) => renderDay(picked, context), [renderDay, context]);
  const reviewSlot = React.useCallback(
    (id: string) => <ReviewContainer store={context.store} id={id} />,
    [context.store],
  );
  const progressSlot = React.useCallback(
    (view: ProgressView) => <ProgressContainer key={view} store={context.store} view={view} />,
    [context.store],
  );
  return (
    <ResultsContainer
      store={context.store}
      day={day}
      review={review}
      progress={progress}
      renderProgress={progressSlot}
      back={context.back}
      renderDay={slot}
      renderReview={reviewSlot}
    />
  );
}

/** Results, the records, the weekly sets, a review and a past day. Back from any of them goes up to Results. */
export const resultsRoutes = (renderDay: RenderDay): Route[] => [
  {
    path: 'history',
    tab: 'history',
    titled: true,
    render: c => <ResultsRoute context={c} day={null} renderDay={renderDay} />,
  },
  {
    path: 'history/review/:id',
    tab: 'history',
    titled: true,
    parent: () => '#/history',
    render: c => <ResultsRoute context={c} day={null} review={c.params.id!} renderDay={renderDay} />,
  },
  ...(['records', 'volume'] as const).map((progress): Route => ({
    path: `history/${progress}`,
    tab: 'history',
    titled: true,
    parent: () => '#/history',
    render: c => <ResultsRoute context={c} day={null} progress={progress} renderDay={renderDay} />,
  })),
  {
    path: 'history/:day',
    tab: 'history',
    titled: true,
    parent: () => '#/history',
    render: c => <ResultsRoute context={c} day={c.params.day!} renderDay={renderDay} />,
  },
];
