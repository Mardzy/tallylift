import { Title2 } from '@fluentui/react-components';
import { DisclaimerNotice } from '../../shared/disclaimer';
import { ActionRow, Button, TitleBar } from '../../ui';
import { useFirstRunContext } from './firstRunContext';
import { strings } from './strings';
import { useFirstRunStyles } from './useFirstRunStyles.styles';

/** The welcome: what the app is, the health notice, and Get started, which is the agreement. */
export function WelcomeScreen() {
  const mirrored = useFirstRunContext(s => s.mirrored);
  const getStarted = useFirstRunContext(s => s.getStarted);
  const classes = useFirstRunStyles({ mirrored });
  return (
    <>
      <TitleBar title={strings.appName} mirrored={mirrored} className={classes.bar} />
      <Title2 as="p" className={classes.tagline}>
        {strings.tagline}
      </Title2>
      <DisclaimerNotice />
      <ActionRow
        mirrored={mirrored}
        primary={
          <Button appearance="primary" onClick={getStarted}>
            {strings.getStarted}
          </Button>
        }
      />
    </>
  );
}
