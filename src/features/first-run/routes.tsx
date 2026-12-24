import { exerciseNames as exercises } from '../../../lib/exercise-catalog';
import type { ExerciseNames } from '../../../lib/types';
import type { Route } from '../../routes';
import { Builder } from './builder/Builder';
import { PopularSplits } from './popular/PopularSplits';

const library = exercises as ExerciseNames;

/** The split builder, opened from the welcome screen and from Splits, and the guide to popular splits it links to. */
export const routes: Route[] = [
  {
    path: 'build',
    tab: 'more',
    parent: () => '#/splits',
    titled: true,
    render: c => <Builder store={c.store} library={library} parent={c.back} />,
  },
  {
    path: 'splits/~popular',
    tab: 'more',
    titled: true,
    parent: () => '#/splits',
    render: c => <PopularSplits parent={c.back} />,
  },
];
