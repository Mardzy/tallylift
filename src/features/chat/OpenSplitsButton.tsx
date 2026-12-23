import * as React from 'react';
import { Button } from '../../ui';
import { splitCardStrings } from './strings';
import { chatStore } from './useChatStore';

/** The route of Splits, where the plan editor takes over. */
export const SPLITS_HASH = '#/splits';

/** Open on a started split's line: closes the AI coach and goes to Splits. Back goes up as usual. */
export function OpenSplitsButton() {
  const onClick = React.useCallback(() => {
    chatStore.getState().close();
    location.hash = SPLITS_HASH;
  }, []);
  return (
    <Button appearance="transparent" aria-label={splitCardStrings.openNamed} onClick={onClick}>
      {splitCardStrings.open}
    </Button>
  );
}
