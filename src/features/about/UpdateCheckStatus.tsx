import { MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components';
import { Button } from '../../ui';
import type { UpdateCheck as UpdateCheckState } from './useUpdateCheck';
import { updateStrings } from './strings';

const errorText = {
  offline: updateStrings.offline,
  'rate-limited': updateStrings.rateLimited,
  failed: updateStrings.failed,
} as const;

/** What the last check found, announced politely. Always present, empty until a check ends; sits outside the list. */
export function UpdateCheckStatus({ update }: { update: UpdateCheckState }) {
  const { result, error } = update;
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
            <Button as="a" href={result.url} target="_blank" rel="noopener noreferrer" appearance="primary">
              {updateStrings.openRelease}
            </Button>
          </MessageBarActions>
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
