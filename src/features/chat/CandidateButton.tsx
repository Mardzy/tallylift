import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';

/** One candidate the command offered: sends its name as the next message. */
export function CandidateButton({ name }: { name: string }) {
  const send = useChatContext(s => s.send);
  const onClick = React.useCallback(() => void send(name), [send, name]);
  return (
    <Button size="small" onClick={onClick}>
      {name}
    </Button>
  );
}
