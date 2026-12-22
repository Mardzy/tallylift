import exercises from '../../../exercises.json';
import type { ExerciseNames } from '../../../lib/types';
import OneOff from '../../OneOff';
import type { Route } from '../../routes';
import { OverviewScreen } from './OverviewScreen';
import { QuickAddScreen } from './QuickAddScreen';
import { TrainScreen } from './TrainScreen';

const library = exercises as ExerciseNames;

/** Train today, logging a workout on the spot (still as it was), and Quick add. */
export const routes: Route[] = [
  {
    path: 'today',
    tab: 'today',
    titled: true,
    render: c => <TrainScreen store={c.store} revision={c.revision} onChanged={c.onChanged} />,
  },
  {
    path: 'today/overview',
    tab: 'today',
    titled: true,
    parent: () => '#/today',
    render: c => <OverviewScreen back={c.back ?? '#/today'} />,
  },
  {
    path: 'oneoff',
    tab: 'today',
    parent: () => '#/today',
    render: c => <OneOff store={c.store} library={library} onChanged={c.onChanged} />,
  },
  {
    path: 'profile/quick-add',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <QuickAddScreen store={c.store} back={c.back} onChanged={c.onChanged} />,
  },
];
