import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { RestoreBackupDialog } from '../../shared/restore';
import { ActionRow, Button, TitleBar } from '../../ui';
import { useFirstRunContext } from './firstRunContext';
import { StartChoices } from './StartChoices';
import { strings } from './strings';
import { useFirstRunStyles } from './useFirstRunStyles.styles';

/** How to start: the choices, why a start failed, and Back to the welcome. */
export function StartScreen() {
  const mirrored = useFirstRunContext(s => s.mirrored);
  const error = useFirstRunContext(s => s.error);
  const toWelcome = useFirstRunContext(s => s.toWelcome);
  const restore = useFirstRunContext(s => s.restore);
  const classes = useFirstRunStyles({ mirrored });
  return (
    <>
      <TitleBar title={strings.startTitle} mirrored={mirrored} className={classes.bar} />
      <Body1 className={classes.lead}>{strings.startLead}</Body1>
      <StartChoices />
      {(error ?? restore.failure) && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{error ?? restore.failure}</MessageBarBody>
        </MessageBar>
      )}
      <RestoreBackupDialog restore={restore} mirrored={mirrored} />
      <ActionRow mirrored={mirrored} primary={<Button onClick={toWelcome}>{strings.back}</Button>} />
    </>
  );
}
