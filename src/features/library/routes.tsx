import Exercises, { ExerciseDetail, ExerciseFormPage } from '../../ExercisesScreen';
import type { Route } from '../../routes';

const exercise = (params: Record<string, string>) => `#/exercises/${encodeURIComponent(params.id!)}`;

/** The exercise library. Back goes up: edit, exercise, list, More. */
export const routes: Route[] = [
  {
    path: 'exercises',
    tab: 'more',
    parent: () => '#/more',
    render: c => <Exercises store={c.store} revision={c.revision} />,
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
    parent: () => '#/exercises',
    render: c => <ExerciseDetail store={c.store} revision={c.revision} id={c.params.id!} onChanged={c.onChanged} />,
  },
  {
    path: 'exercises/:id/edit',
    tab: 'more',
    parent: exercise,
    render: c => <ExerciseFormPage store={c.store} revision={c.revision} id={c.params.id!} onChanged={c.onChanged} />,
  },
];
