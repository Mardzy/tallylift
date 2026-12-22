import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';
import { actionStrings } from './strings';

/** Undo for one action line, named for the change it reverts. */
export function UndoButton({ action, what }: { action: string; what: string }) {
  const undo = useChatContext(s => s.undo);
  const onClick = React.useCallback(() => void undo(action), [undo, action]);
  return (
    <Button appearance="transparent" aria-label={actionStrings.undoNamed({ what })} onClick={onClick}>
      {actionStrings.undo}
    </Button>
  );
}
