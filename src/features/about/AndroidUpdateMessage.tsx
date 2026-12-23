import { MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components';
import type { AndroidInstallErrorCode } from '../../../lib/releases';
import { ExternalLinkButton } from '../../shared/external-link';
import { androidUpdateStrings as t, updateStrings } from './strings';

const text = {
  permission: t.permission,
  offline: t.offline,
  unpublished: t.unpublished,
  'too-large': t.tooLarge,
  busy: t.busy,
  cancelled: t.cancelled,
  'not-newer': t.notNewer,
  'wrong-signer': t.wrongSigner,
  unverified: t.unverified,
  failed: t.failed,
} as const;

/** Where the release page helps: not for a missing switch, a decline, or an update that is not needed. */
const NO_FALLBACK: readonly AndroidInstallErrorCode[] = ['permission', 'cancelled', 'busy', 'not-newer', 'offline'];

/** Why the last Update now stopped, with the release page as the way out where it helps. */
export function AndroidUpdateMessage({
  error,
  releaseUrl,
}: {
  error: AndroidInstallErrorCode;
  releaseUrl: string | null;
}) {
  return (
    <MessageBar intent={error === 'cancelled' || error === 'not-newer' ? 'warning' : 'error'}>
      <MessageBarBody>{text[error]}</MessageBarBody>
      {releaseUrl && !NO_FALLBACK.includes(error) && (
        <MessageBarActions>
          <ExternalLinkButton href={releaseUrl}>{updateStrings.openRelease}</ExternalLinkButton>
        </MessageBarActions>
      )}
    </MessageBar>
  );
}
