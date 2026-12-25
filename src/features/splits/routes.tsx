import type { Route } from '../../routes';
import { EditSplitScreen } from './EditSplitScreen';
import { SessionFormScreen } from './session/SessionFormScreen';
import { SlotFormScreen } from './slot/SlotFormScreen';
import { SplitsPage } from './SplitsPage';
import { routeSegment } from '../../shared/route-segment/routeSegment';

const session = (params: Record<string, string>) => `#/splits/${routeSegment(params.session!)}`;

/**
 * Splits, their sessions and slots. Back goes up one level: slot or edit, session, Splits, More. The list and Edit
 * split, the session and slot screens are all rebuilt.
 */
export const routes: Route[] = [
  {
    path: 'splits',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <SplitsPage store={c.store} back={c.back} session={null} />,
  },
  {
    path: 'splits/~edit',
    tab: 'more',
    titled: true,
    parent: () => '#/splits',
    render: c => <EditSplitScreen store={c.store} />,
  },
  {
    path: 'splits/new',
    tab: 'more',
    parent: () => '#/splits',
    titled: true,
    render: c => <SessionFormScreen store={c.store} name={null} />,
  },
  {
    path: 'splits/:session',
    tab: 'more',
    parent: () => '#/splits',
    titled: true,
    render: c => <SplitsPage store={c.store} back={c.back} session={c.params.session!} />,
  },
  {
    path: 'splits/:session/edit',
    tab: 'more',
    parent: session,
    titled: true,
    render: c => <SessionFormScreen store={c.store} name={c.params.session!} />,
  },
  {
    path: 'splits/:session/slot/:slot',
    tab: 'more',
    parent: session,
    titled: true,
    render: c => <SlotFormScreen store={c.store} session={c.params.session!} slot={c.params.slot!} />,
  },
];
