import type { Route } from '../../routes';
import { ExerciseFormScreen } from './ExerciseFormScreen';
import { LibraryContainer } from './LibraryContainer';
import { routeSegment } from '../../shared/route-segment/routeSegment';

const exercise = (params: Record<string, string>) => `#/exercises/${routeSegment(params.id!)}`;

/** The exercise library. Back goes up: edit, exercise, list, More. */
export const routes: Route[] = [
  {
    path: 'exercises',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <LibraryContainer store={c.store} back={c.back} />,
  },
  {
    path: 'exercises/new',
    tab: 'more',
    titled: true,
    parent: () => '#/exercises',
    render: c => <ExerciseFormScreen store={c.store} id={null} back={c.back} />,
  },
  {
    path: 'exercises/:id',
    tab: 'more',
    titled: true,
    parent: () => '#/exercises',
    render: c => <LibraryContainer store={c.store} back={c.back} id={c.params.id!} />,
  },
  {
    path: 'exercises/:id/edit',
    tab: 'more',
    titled: true,
    parent: exercise,
    render: c => <ExerciseFormScreen store={c.store} id={c.params.id!} back={c.back} />,
  },
];
