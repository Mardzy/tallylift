import * as React from 'react';
import { ReviewScreen } from '../../HistoryScreen';
import type { Route, RouteContext } from '../../routes';
import { ResultsContainer } from './ResultsContainer';

/** The screen of one logged day: Train's, which Results can't import, so `src/app/` passes it in. */
export type RenderDay = (day: string, context: RouteContext) => React.ReactNode;

interface ResultsRouteProps {
  context: RouteContext;
  day: string | null;
  renderDay: RenderDay;
}

/** Results with its day slot bound to the route's context. */
function ResultsRoute({ context, day, renderDay }: ResultsRouteProps) {
  const slot = React.useCallback((picked: string) => renderDay(picked, context), [renderDay, context]);
  return <ResultsContainer store={context.store} day={day} back={context.back} renderDay={slot} />;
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
    parent: () => '#/history',
    render: c => <ReviewScreen id={c.params.id!} />,
  },
  {
    path: 'history/:day',
    tab: 'history',
    titled: true,
    parent: () => '#/history',
    render: c => <ResultsRoute context={c} day={c.params.day!} renderDay={renderDay} />,
  },
];
