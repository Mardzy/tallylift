import * as React from 'react';
import type { Route } from '../../routes';
import { AboutScreen } from './AboutScreen';
const LicencesScreen = React.lazy(() => import('./licences/LicencesScreen').then(m => ({ default: m.LicencesScreen })));

/** About, under More. Back goes up to More, except from 1024 px, where About is a sidebar item. */
export const routes: Route[] = [
  {
    path: 'more/about',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <AboutScreen back={c.back} />,
  },
  {
    path: 'more/about/licences',
    tab: 'more',
    titled: true,
    parent: () => '#/more/about',
    render: () => (
      <React.Suspense fallback={null}>
        <LicencesScreen back="#/more/about" />
      </React.Suspense>
    ),
  },
];
