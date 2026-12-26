import * as React from 'react';
import { Body1, Caption1, Subtitle1 } from '@fluentui/react-components';
import { dismissCoachButton } from '../../shared/coach';
import { Button, IconTile } from '../../ui';
import { AiCoachIcon } from './AiCoachIcon';
import { openSetup } from './setup';
import { noKeyStrings } from './strings';
import { useChatStore } from './useChatStore';
import { useNoKeyChatStyles } from './useNoKeyChatStyles.styles';

/** The chat with no API key: the pitch, Set up the AI coach and Hide the AI button. No composer. */
export function NoKeyChat() {
  const close = useChatStore(s => s.close);
  const classes = useNoKeyChatStyles();
  // Said outright, so it also holds when the keystore could not be read.
  const hide = React.useCallback(() => {
    dismissCoachButton();
    close();
  }, [close]);
  return (
    <div className={classes.root}>
      <IconTile color="green" className={classes.tile}>
        <AiCoachIcon />
      </IconTile>
      <Subtitle1 as="h3">{noKeyStrings.heading}</Subtitle1>
      <Body1 className={classes.pitch}>{noKeyStrings.pitch}</Body1>
      <div className={classes.buttons}>
        <Button appearance="primary" size="large" onClick={openSetup}>
          {noKeyStrings.setUp}
        </Button>
        <Button appearance="subtle" onClick={hide}>
          {noKeyStrings.hide}
        </Button>
        <Caption1 className={classes.pitch}>{noKeyStrings.hideNote}</Caption1>
      </div>
    </div>
  );
}
