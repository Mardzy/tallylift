import type { Route } from '../../routes';
import { SyncContainer } from './SyncContainer';

/**
 * GitHub sync, under More. Back goes up to More (none from 1024 px, where sync is a sidebar item). While sync isn't
 * connected the screen is the connect step (#761).
 */
export const routes: Route[] = [
  {
    path: 'more/sync',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => (
      <SyncContainer dir={c.dir} changeFolder={c.changeFolder} connectGitHub={c.connectGitHub} back={c.back} />
    ),
  },
];
