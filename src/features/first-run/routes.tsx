import exercises from '../../../exercises.json';
import type { ExerciseNames } from '../../../lib/types';
import type { Route } from '../../routes';
import Wizard from '../../Wizard';

const library = exercises as ExerciseNames;

/** The split builder, opened from the welcome screen and from Splits. */
export const routes: Route[] = [
  {
    path: 'build',
    tab: 'more',
    parent: () => '#/splits',
    render: c => <Wizard store={c.store} library={library} revision={c.revision} onChanged={c.onChanged} />,
  },
];
