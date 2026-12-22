import * as React from 'react';
import type { Route, RouteContext } from '../../routes';
import { ResultsContainer } from './ResultsContainer';
import { ReviewContainer } from './ReviewContainer';

/** The screen of one logged day: Train's, which Results can't import, so `src/app/` passes it in. */
export type RenderDay = (day: string, context: RouteContext) => React.ReactNode;

interface ResultsRouteProps {
  context: RouteContext;
  day: string | null;
  review?: string | null;
  renderDay: RenderDay;
}

/** Results with its day slot bound to the route's context. */
function ResultsRoute({ context, day, review = null, renderDay }: ResultsRouteProps) {
  const slot = React.useCallback((picked: string) => renderDay(picked, context), [renderDay, context]);
  const reviewSlot = React.useCallback(
    (id: string) => <ReviewContainer store={context.store} id={id} />,
    [context.store],
  );
  return (
    <ResultsContainer
      store={context.store}
      day={day}
      review={review}
      back={context.back}
      renderDay={slot}
      renderReview={reviewSlot}
    />
  );
}

/** Results, a review and a past day. Back from a review or a past day goes up to Results. */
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
  {
    path: 'history/:day',
    tab: 'history',
    titled: true,
    parent: () => '#/history',
    render: c => <ResultsRoute context={c} day={c.params.day!} renderDay={renderDay} />,
  },
];
