import { MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components';
import { TitleBar } from '../../ui';
import { ConflictSection } from './ConflictSection';
import { CopySection } from './CopySection';
import { DisconnectDialog } from './DisconnectDialog';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import { SyncActions } from './SyncActions';
import { SyncStatusBar } from './SyncStatusBar';
import { useSyncStyles } from './useSyncStyles.styles';

/** GitHub sync, at #/more/sync: its status, the files that need a choice, set-aside copies, Sync now and Disconnect. */
export function SyncScreen({ className }: { className?: string }) {
  const connected = useSyncContext(s => s.connected);
  const back = useSyncContext(s => s.back);
  const failure = useSyncContext(s => s.failure);
  const mirrored = useSyncContext(s => s.mirrored);
  const publicRepo = useSyncContext(s => s.publicRepo);
  const classes = useSyncStyles({ className });
  if (!connected) return null;
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  return (
    <main>
      <TitleBar title={strings.title} mirrored={mirrored} {...backProps} />
      <div className={classes.root}>
        {publicRepo && (
          <MessageBar intent="warning" role="alert">
            <MessageBarBody>
              <MessageBarTitle>{strings.publicRepo.title}</MessageBarTitle> {strings.publicRepo.text}
            </MessageBarBody>
          </MessageBar>
        )}
        <SyncStatusBar />
        {failure && (
          <MessageBar intent="error" role="alert">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        )}
      </div>
      <ConflictSection />
      <CopySection />
      <SyncActions />
      <DisconnectDialog />
    </main>
  );
}
