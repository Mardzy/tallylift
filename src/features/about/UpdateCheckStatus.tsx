import { MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components';
import { useAndroidUpdateState } from '../../shared/android-update/useAndroidUpdateState';
import { useInstallUpdateState } from '../../shared/desktop-update/useInstallUpdateState';
import { Button } from '../../ui';
import { ExternalLinkButton } from '../../shared/external-link';
import type { UpdateCheck as UpdateCheckState } from './useUpdateCheck';
import { AndroidUpdateAction } from './AndroidUpdateAction';
import { androidUpdateStrings, updateStrings } from './strings';

const errorText = {
  offline: updateStrings.offline,
  'rate-limited': updateStrings.rateLimited,
  failed: updateStrings.failed,
} as const;

const androidText = {
  permission: androidUpdateStrings.permission,
  offline: androidUpdateStrings.offline,
  unpublished: androidUpdateStrings.unpublished,
  'too-large': androidUpdateStrings.tooLarge,
  busy: androidUpdateStrings.busy,
  cancelled: androidUpdateStrings.cancelled,
  unverified: androidUpdateStrings.unverified,
  failed: androidUpdateStrings.failed,
} as const;

const installText = {
  offline: updateStrings.installOffline,
  failed: updateStrings.installFailed,
  restart: updateStrings.installRestart,
  none: updateStrings.installNone,
} as const;

/** What the last check found, announced politely. Always present, empty until a check ends; sits outside the list. */
export function UpdateCheckStatus({ update }: { update: UpdateCheckState }) {
  const { result, error } = update;
  const installer = useInstallUpdateState();
  const android = useAndroidUpdateState();
  return (
    <div role="status">
      {result?.status === 'current' && (
        <MessageBar intent="success">
          <MessageBarBody>{updateStrings.latest({ version: result.version })}</MessageBarBody>
        </MessageBar>
      )}
      {result?.status === 'available' && (
        <MessageBar intent="info">
          <MessageBarBody>{updateStrings.available({ version: result.version })}</MessageBarBody>
          <MessageBarActions>
            {android.available && result.url ? (
              <AndroidUpdateAction android={android} version={result.version} />
            ) : installer.error === 'restart' ? null : installer.available ? (
              <Button appearance="primary" disabled={installer.installing} onClick={installer.install}>
                {installer.installing ? updateStrings.installing : updateStrings.install}
              </Button>
            ) : (
              <ExternalLinkButton href={result.url}>{updateStrings.openRelease}</ExternalLinkButton>
            )}
          </MessageBarActions>
        </MessageBar>
      )}
      {(installer.error || installer.none) && (
        <MessageBar intent={installer.error === 'restart' ? 'warning' : 'error'}>
          <MessageBarBody>{installText[installer.error ?? 'none']}</MessageBarBody>
          {installer.error !== 'restart' && result?.status === 'available' && (
            <MessageBarActions>
              <ExternalLinkButton href={result.url}>{updateStrings.openRelease}</ExternalLinkButton>
            </MessageBarActions>
          )}
        </MessageBar>
      )}
      {android.available && android.error && (
        <MessageBar intent={android.error === 'cancelled' ? 'warning' : 'error'}>
          <MessageBarBody>{androidText[android.error]}</MessageBarBody>
          {android.error !== 'permission' && android.error !== 'cancelled' && result?.status === 'available' && (
            <MessageBarActions>
              <ExternalLinkButton href={result.url}>{updateStrings.openRelease}</ExternalLinkButton>
            </MessageBarActions>
          )}
        </MessageBar>
      )}
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{errorText[error]}</MessageBarBody>
        </MessageBar>
      )}
    </div>
  );
}
