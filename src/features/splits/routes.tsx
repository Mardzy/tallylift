import PopularSplits from '../../PopularSplits';
import type { Route } from '../../routes';
import { SessionDetailPage, SessionFormPage, SlotFormPage } from '../../SessionsScreen';
import { EditSplitScreen } from './EditSplitScreen';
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
  { path: 'splits/~popular', tab: 'more', parent: () => '#/splits', render: () => <PopularSplits /> },
  {
    path: 'splits/new',
    tab: 'more',
    parent: () => '#/splits',
    render: c => <SessionFormPage store={c.store} revision={c.revision} session={null} onChanged={c.onChanged} />,
  },
  {
    path: 'splits/:session',
    tab: 'more',
    parent: () => '#/splits',
    render: c => (
      <SessionDetailPage store={c.store} revision={c.revision} session={c.params.session!} onChanged={c.onChanged} />
    ),
  },
  {
    path: 'splits/:session/edit',
    tab: 'more',
    parent: session,
    render: c => (
      <SessionFormPage store={c.store} revision={c.revision} session={c.params.session!} onChanged={c.onChanged} />
    ),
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
