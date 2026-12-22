import { EditProfileBody } from './EditProfileBody';
import { EditProfileProvider } from './EditProfileContext';
import type { EditProfileOptions } from './useEditProfileState';

/** The Edit profile screen: the form over profile.md. */
export function EditProfileScreen({ store }: EditProfileOptions) {
  return (
    <EditProfileProvider store={store}>
      <EditProfileBody />
    </EditProfileProvider>
  );
}
