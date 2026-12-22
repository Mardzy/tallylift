import { MeasurementsEditPage, Profile, ProfileEditPage } from '../../ProfileScreen';
import type { Route } from '../../routes';
import SettingsScreen from '../../SettingsScreen';

/** Profile and its edit screens, and Settings (which lives under More). Back from each goes up to Profile or More. */
export const routes: Route[] = [
  {
    path: 'profile',
    tab: 'more',
    parent: () => '#/more',
    render: c => <Profile store={c.store} revision={c.revision} onChanged={c.onChanged} />,
  },
  {
    path: 'profile/edit',
    tab: 'more',
    parent: () => '#/profile',
    render: c => <ProfileEditPage store={c.store} revision={c.revision} weight={undefined} onChanged={c.onChanged} />,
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
