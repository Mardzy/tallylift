import type { ProfileOptions } from './useProfileState';
import { ProfileBody } from './ProfileBody';
import { ProfileProvider } from './ProfileContext';

/** The Profile screen: reads profile.md, deletes entries with Undo. The forms are still legacy (#215, #216, #88). */
export function ProfileScreen({ store, back }: ProfileOptions & { back: string | null }) {
  return (
    <ProfileProvider store={store}>
      <ProfileBody back={back} />
    </ProfileProvider>
  );
}
