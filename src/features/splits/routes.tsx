import type { Route } from '../../routes';
import { EditSplitScreen } from './EditSplitScreen';
import { SessionFormScreen } from './session/SessionFormScreen';
import { SlotFormScreen } from './slot/SlotFormScreen';
import { SplitsPage } from './SplitsPage';

const session = (params: Record<string, string>) => `#/splits/${encodeURIComponent(params.session!)}`;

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
    render: c => <SplitsPage store={c.store} onChanged={c.onChanged} back={c.back} session={null} />,
  },
  {
    path: 'splits/~edit',
    tab: 'more',
    titled: true,
    parent: () => '#/splits',
    render: c => <EditSplitScreen store={c.store} onChanged={c.onChanged} />,
  },
  {
    path: 'splits/new',
    tab: 'more',
    parent: () => '#/splits',
    titled: true,
    render: c => <SessionFormScreen store={c.store} name={null} onChanged={c.onChanged} />,
  },
  {
    path: 'splits/:session',
    tab: 'more',
    parent: () => '#/splits',
    titled: true,
    render: c => <SplitsPage store={c.store} onChanged={c.onChanged} back={c.back} session={c.params.session!} />,
  },
  {
    path: 'splits/:session/edit',
    tab: 'more',
    parent: session,
    titled: true,
    render: c => <SessionFormScreen store={c.store} name={c.params.session!} onChanged={c.onChanged} />,
  },
  {
    path: 'splits/:session/slot/:slot',
    tab: 'more',
    parent: session,
    titled: true,
    render: c => (
      <SlotFormScreen store={c.store} session={c.params.session!} slot={c.params.slot!} onChanged={c.onChanged} />
    ),
  },
];
