import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { Button, SkeletonRows, TitleBar } from '../../ui';
import { ProfileAbout } from './ProfileAbout';
import { ProfileConfirm } from './ProfileConfirm';
import { useProfileContext } from './ProfileContext';
import { ProfileEntries } from './ProfileEntries';
import { EditIcon } from './EditIcon';
import { strings } from './strings';
import { useProfileStyles } from './useProfileStyles.styles';

/** Profile, at #/profile: you, bodyweight and measurements. */
export function ProfileBody({ back, className }: { back: string | null; className?: string }) {
  const status = useProfileContext(s => s.status);
  const loadError = useProfileContext(s => s.loadError);
  const failure = useProfileContext(s => s.failure);
  const mirrored = useProfileContext(s => s.mirrored);
  const classes = useProfileStyles({ mirrored, className });
  return (
    <main>
      <TitleBar
        title={strings.title}
        mirrored={mirrored}
        {...(back !== null && { backHref: back, backLabel: strings.back })}
        actions={[
          <Button
            key="edit"
            as="a"
            href="#/profile/edit"
            appearance="subtle"
            icon={<EditIcon />}
            aria-label={strings.editProfile}
          />,
        ]}
      />
      <div className={classes.root}>
        {status === 'loading' && <SkeletonRows count={4} label={strings.loading} />}
        {status === 'failed' && (
          <MessageBar intent="error">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        )}
        {failure && (
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        )}
        {status === 'ready' && (
          <>
            <ProfileAbout />
            <ProfileEntries />
          </>
        )}
      </div>
      <ProfileConfirm />
    </main>
  );
}
