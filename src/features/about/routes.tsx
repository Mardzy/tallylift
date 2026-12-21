import About from '../../AboutScreen';
import type { Route } from '../../routes';

/** More (for now it shows About, until the More screen of #85 replaces it) and the screens under it. */
export const routes: Route[] = [
  { path: 'more', tab: 'more', render: () => <About /> },
  { path: 'more/*', tab: 'more', parent: () => '#/more', render: () => <About /> },
];
