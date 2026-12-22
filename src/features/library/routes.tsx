import { ExerciseFormPage } from '../../ExercisesScreen';
import type { Route } from '../../routes';
import { ExerciseDetailContainer } from './ExerciseDetailContainer';
import { LibraryContainer } from './LibraryContainer';

const exercise = (params: Record<string, string>) => `#/exercises/${encodeURIComponent(params.id!)}`;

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
    parent: () => '#/exercises',
    render: c => <ExerciseFormPage store={c.store} revision={c.revision} id={null} onChanged={c.onChanged} />,
  },
  {
    path: 'exercises/:id',
    tab: 'more',
    titled: true,
    parent: () => '#/exercises',
    render: c => <ExerciseDetailContainer store={c.store} id={c.params.id!} back={c.back} />,
  },
  {
    path: 'exercises/:id/edit',
    tab: 'more',
    parent: exercise,
    render: c => <ExerciseFormPage store={c.store} revision={c.revision} id={c.params.id!} onChanged={c.onChanged} />,
  },
];
