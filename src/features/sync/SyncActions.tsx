import { ActionRow, Button } from '../../ui';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import { useSyncStyles } from './useSyncStyles.styles';

/** Sync now, and Disconnect. */
export function SyncActions() {
  const busy = useSyncContext(s => s.busy);
  const syncNow = useSyncContext(s => s.syncNow);
  const askDisconnect = useSyncContext(s => s.askDisconnect);
  const mirrored = useSyncContext(s => s.mirrored);
  const classes = useSyncStyles({});
  return (
    <div className={classes.root}>
      <ActionRow
        mirrored={mirrored}
        secondary={<Button onClick={askDisconnect}>{strings.disconnect}</Button>}
        primary={
          <Button appearance="primary" disabled={busy} onClick={syncNow}>
            {busy ? strings.status.syncing : strings.syncNow}
          </Button>
        }
      />
    </div>
  );
}
