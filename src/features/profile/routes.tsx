import type { Route } from '../../routes';
import { EditProfileScreen } from './EditProfileScreen';
import { MeasurementFormScreen } from './MeasurementFormScreen';
import { ProfileScreen } from './ProfileScreen';
import { SettingsScreen } from './SettingsScreen';
import { WeightFormScreen } from './WeightFormScreen';

/** Profile and its edit screens, and Settings (which lives under More). Back from each goes up to Profile or More. */
export const routes: Route[] = [
  {
    path: 'profile',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => <ProfileScreen store={c.store} back={c.back} />,
  },
  {
    path: 'profile/edit',
    tab: 'more',
    titled: true,
    parent: () => '#/profile',
    render: c => <EditProfileScreen store={c.store} />,
  },
  {
    path: 'profile/weight/:date',
    tab: 'more',
    titled: true,
    parent: () => '#/profile',
    render: c => <WeightFormScreen store={c.store} date={c.params.date === 'new' ? null : (c.params.date ?? null)} />,
  },
  {
    path: 'profile/measurements/:date',
    tab: 'more',
    titled: true,
    parent: () => '#/profile',
    render: c => (
      <MeasurementFormScreen store={c.store} date={c.params.date === 'new' ? null : (c.params.date ?? null)} />
    ),
  },
  {
    path: 'more/settings',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => (
      <SettingsScreen
        dir={c.dir}
        sampleData={c.sampleData}
        changeFolder={c.changeFolder}
        resetSampleData={c.resetSampleData}
        exportData={c.exportData}
        restoreTarget={c.restoreTarget}
        restored={c.restored}
        back={c.back}
        sync={c.sync}
      />
    ),
  },
];
