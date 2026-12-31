import { AddActivityScreen } from './AddActivityScreen';
import { CalendarScreen } from './CalendarScreen';
import { LogWorkoutScreen } from './LogWorkoutScreen';
import type { Route } from '../../routes';
import { OverviewScreen } from './OverviewScreen';
import { QuickAddScreen } from './QuickAddScreen';
import { TrainScreen } from './TrainScreen';
import { VoiceContainer } from './voice/VoiceContainer';

/** Train today, logging a workout on the spot, and Quick add. */
export const routes: Route[] = [
  {
    path: 'today',
    tab: 'today',
    titled: true,
    render: c => <TrainScreen store={c.store} />,
  },
  {
    // Voice workout (#1029), hidden until the voiceWorkout flag is on.
    path: 'today/voice',
    tab: 'today',
    titled: true,
    flag: 'voiceWorkout',
    parent: () => '#/today',
    render: c => <VoiceContainer store={c.store} back={c.back ?? '#/today'} />,
  },
  {
    path: 'today/overview',
    tab: 'today',
    titled: true,
    parent: () => '#/today',
    render: c => <OverviewScreen store={c.store} back={c.back ?? '#/today'} />,
  },
  {
    path: 'today/calendar',
    tab: 'today',
    titled: true,
    parent: () => '#/today',
    render: c => <CalendarScreen store={c.store} back={c.back ?? '#/today'} />,
  },
  {
    // The calendar on a given day, after adding an activity there.
    path: 'today/calendar/:date',
    tab: 'today',
    titled: true,
    parent: () => '#/today',
    render: c => <CalendarScreen key={c.params.date} store={c.store} back="#/today" day={c.params.date!} />,
  },
  {
    path: 'oneoff',
    tab: 'today',
    titled: true,
    parent: () => '#/today',
    render: c => <LogWorkoutScreen store={c.store} back={c.back} />,
  },
  {
    path: 'activity',
    tab: 'today',
    titled: true,
    parent: () => '#/today',
    render: c => <AddActivityScreen store={c.store} back={c.back} />,
  },
  {
    // Add activity with the day filled in, from the calendar.
    path: 'activity/:date',
    tab: 'today',
    titled: true,
    parent: params => `#/today/calendar/${params.date}`,
    render: c => <AddActivityScreen key={c.params.date} store={c.store} back={c.back} day={c.params.date!} />,
  },
  {
    path: 'profile/quick-add',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <QuickAddScreen store={c.store} back={c.back} />,
  },
];
