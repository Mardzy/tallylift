import type { Route } from '../../routes';
import { SyncContainer } from './SyncContainer';

/**
 * GitHub sync, under More. Back goes up to More (none from 1024 px, where sync is a sidebar item). The screen goes
 * home while sync isn't connected, as an unknown link does.
 */
export const routes: Route[] = [
  {
    path: 'more/sync',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <SyncContainer dir={c.dir} onChanged={c.onChanged} changeFolder={c.changeFolder} back={c.back} />,
  },
];
