import * as React from 'react';
import { DISCLAIMER_VERSION, readDisclaimerAck, recordDisclaimerAck } from '../../shared/disclaimer';

const ABOUT = '#/more/about';

/** Whether the person agreed to an older Health and safety text, and what to do about it. */
export function useDisclaimerUpdateState() {
  const [open, setOpen] = React.useState(() => {
    const ack = readDisclaimerAck();
    // The shell only shows once a data folder is open, so no saved agreement here means an existing person who never agreed: ask once.
    return ack === null || ack.version !== DISCLAIMER_VERSION;
  });
  const agree = React.useCallback(() => {
    recordDisclaimerAck();
    setOpen(false);
  }, []);
  // Reading is not agreeing: the notice comes back on the next launch.
  const read = React.useCallback(() => {
    location.hash = ABOUT;
    setOpen(false);
  }, []);
  return { open, agree, read };
}
