import { Body1, MessageBar, MessageBarBody, Subtitle2 } from '@fluentui/react-components';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import { useSyncStyles } from './useSyncStyles.styles';

/** What the sync is doing now, as a bar: success, info, warning or danger with its icon, and the sentences. */
export function SyncStatusBar() {
  const status = useSyncContext(s => s.status);
  const repo = useSyncContext(s => s.repo);
  const classes = useSyncStyles({});
  if (!status) return null;
  return (
    <MessageBar intent={status.intent} role="status" aria-label={strings.statusLabel}>
      <MessageBarBody>
        <div className={classes.lines}>
          {repo && <Subtitle2 as="span">{repo}</Subtitle2>}
          {status.lines.map(line => (
            <Body1 key={line} as="span">
              {line}
            </Body1>
          ))}
          {status.error && <Body1 as="span">{status.error}</Body1>}
        </div>
      </MessageBarBody>
    </MessageBar>
  );
}
