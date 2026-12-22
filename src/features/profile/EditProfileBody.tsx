import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../shared/forms';
import { SkeletonRows, TitleBar } from '../../ui';
import { useEditProfileContext } from './EditProfileContext';
import { EditProfileForm } from './EditProfileForm';
import { strings } from './strings';
import { useEditProfileStyles } from './useEditProfileStyles.styles';

const PARENT = '#/profile';

/** Edit profile, at #/profile/edit. Back and Cancel both go up to Profile. */
export function EditProfileBody() {
  const status = useEditProfileContext(s => s.status);
  const loadError = useEditProfileContext(s => s.loadError);
  const guard = useEditProfileContext(s => s.guard);
  const mirrored = useEditProfileContext(s => s.mirrored);
  const classes = useEditProfileStyles({});
  return (
    <main>
      <TitleBar title={strings.edit.title} mirrored={mirrored} backHref={PARENT} backLabel={strings.back} />
      {status === 'loading' && <SkeletonRows count={3} label={strings.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && <EditProfileForm back={PARENT} />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
