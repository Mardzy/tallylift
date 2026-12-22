import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';

/** One candidate the command offered: sends its name as the next message. */
export function CandidateButton({ name }: { name: string }) {
  const send = useChatContext(s => s.send);
  const focusComposer = useChatContext(s => s.focusComposer);
  const onClick = React.useCallback(() => {
    void send(name);
    // The chips go away with their notice: keep focus in the chat.
    focusComposer();
  }, [send, focusComposer, name]);
  return (
    <Button size="small" onClick={onClick}>
      {name}
    </Button>
  );
}
