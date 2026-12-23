import { MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components';
import { Button, ListRow } from '../../ui';
import type { UpdateCheck as UpdateCheckState } from './useUpdateCheck';
import { updateStrings } from './strings';

const errorText = {
  offline: updateStrings.offline,
  'rate-limited': updateStrings.rateLimited,
  failed: updateStrings.failed,
} as const;

/** The Check for updates row and, under it, what the last check found. */
export function UpdateCheck({ update, mirrored }: { update: UpdateCheckState; mirrored: boolean }) {
  const { check, checking, result, error } = update;
  return (
    <>
      <ListRow
        title={checking ? updateStrings.checking : updateStrings.row}
        secondary={updateStrings.rowText}
        onClick={check}
        disabled={checking}
        mirrored={mirrored}
      />
      <li role="status" aria-live="polite">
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
      </li>
    </>
  );
}
