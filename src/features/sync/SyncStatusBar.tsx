import { Body1, MessageBar, MessageBarBody, Subtitle2 } from '@fluentui/react-components';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';

/** What the sync is doing now, as a bar: success, info, warning or danger with its icon, and the sentences. */
export function SyncStatusBar() {
  const status = useSyncContext(s => s.status);
  const repo = useSyncContext(s => s.repo);
  if (!status) return null;
  return (
    <MessageBar intent={status.intent} role="status" aria-label={strings.statusLabel}>
      <MessageBarBody>
        {repo && <Subtitle2 as="p">{repo}</Subtitle2>}
        {status.lines.map(line => (
          <Body1 key={line} as="p">
            {line}
          </Body1>
        ))}
        {status.error && <Body1 as="p">{status.error}</Body1>}
      </MessageBarBody>
    </MessageBar>
  );
}
