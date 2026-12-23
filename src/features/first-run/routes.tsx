import exercises from '../../../exercises.json';
import type { ExerciseNames } from '../../../lib/types';
import type { Route } from '../../routes';
import { Builder } from './builder/Builder';

const library = exercises as ExerciseNames;

/** The split builder, opened from the welcome screen and from Splits. */
export const routes: Route[] = [
  {
    path: 'build',
    tab: 'more',
    parent: () => '#/splits',
    render: c => <Builder store={c.store} library={library} onChanged={c.onChanged} />,
  },
];
