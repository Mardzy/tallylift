import History, { ReviewScreen } from '../../HistoryScreen';
import type { Route } from '../../routes';
import Workout from '../../Workout';

/** Results, a review and a past day. Back from a review or a past day goes up to Results. */
export const routes: Route[] = [
  { path: 'history', tab: 'history', render: c => <History store={c.store} revision={c.revision} /> },
  {
    path: 'history/review/:id',
    tab: 'history',
    parent: () => '#/history',
    render: c => <ReviewScreen id={c.params.id!} />,
  },
  {
    path: 'history/:day',
    tab: 'history',
    parent: () => '#/history',
    render: c => <Workout store={c.store} onSaved={c.onChanged} revision={c.revision} day={c.params.day!} />,
  },
];
