import { MeasurementsEditPage, ProfileEditPage } from '../../ProfileScreen';
import type { Route } from '../../routes';
import SettingsScreen from '../../SettingsScreen';
import { EditProfileScreen } from './EditProfileScreen';
import { ProfileScreen } from './ProfileScreen';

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
    parent: () => '#/profile',
    render: c => (
      <ProfileEditPage
        store={c.store}
        revision={c.revision}
        weight={c.params.date === 'new' ? null : c.params.date}
        onChanged={c.onChanged}
      />
    ),
  },
  {
    path: 'profile/measurements/:date',
    tab: 'more',
    parent: () => '#/profile',
    render: c => (
      <MeasurementsEditPage
        store={c.store}
        revision={c.revision}
        date={c.params.date === 'new' ? null : c.params.date!}
        onChanged={c.onChanged}
      />
    ),
  },
  {
    path: 'more/settings',
    tab: 'more',
    parent: () => '#/more',
    render: c => <SettingsScreen dir={c.dir} onChangeFolder={c.changeFolder} sync={c.sync} />,
  },
];
