import type { Route } from '../../routes';
import { MoreScreen } from './MoreScreen';

/** More, a destination: no Back. From 1024 px the shell sends #/more to #/profile, as the sidebar lists these rows. */
export const routes: Route[] = [{ path: 'more', tab: 'more', titled: true, render: () => <MoreScreen /> }];
