import exercises from '../../../exercises.json';
import type { ExerciseNames } from '../../../lib/types';
import LogSet from '../../LogSet';
import OneOff from '../../OneOff';
import Page from '../../Page';
import type { Route } from '../../routes';
import { OverviewScreen } from './OverviewScreen';
import { strings } from './strings';
import { TrainScreen } from './TrainScreen';

const library = exercises as ExerciseNames;

/** Train today, logging a workout on the spot, and Quick add. Still the screens as they are. */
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
    parent: () => '#/more',
    render: c => (
      <Page title={strings.quickAddTitle}>
        <LogSet store={c.store} dir={c.dir} onSaved={c.onChanged} />
      </Page>
    ),
  },
];
