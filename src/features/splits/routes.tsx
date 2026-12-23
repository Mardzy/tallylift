import type { Route } from '../../routes';
import { SlotFormPage } from '../../SessionsScreen';
import { EditSplitScreen } from './EditSplitScreen';
import { SessionContainer } from './session/SessionContainer';
import { SessionFormScreen } from './session/SessionFormScreen';
import { SplitsContainer } from './SplitsContainer';

const session = (params: Record<string, string>) => `#/splits/${encodeURIComponent(params.session!)}`;

/**
 * Splits, their sessions and slots. Back goes up one level: slot or edit, session, Splits, More. The list and Edit
 * split are rebuilt; the session and slot screens are still the old ones in `src/SessionsScreen.tsx`.
 */
export const routes: Route[] = [
  {
    path: 'splits',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <SplitsContainer store={c.store} onChanged={c.onChanged} back={c.back} />,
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
    render: c => <SessionContainer store={c.store} name={c.params.session!} onChanged={c.onChanged} />,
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
    render: c => (
      <SlotFormPage
        store={c.store}
        revision={c.revision}
        session={c.params.session!}
        slot={c.params.slot!}
        onChanged={c.onChanged}
      />
    ),
  },
];
