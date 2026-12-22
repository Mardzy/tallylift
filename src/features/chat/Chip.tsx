import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';

/** One suggestion: fills the composer and focuses it; it never sends. */
export function Chip({ text }: { text: string }) {
  const setDraft = useChatContext(s => s.setDraft);
  const focusComposer = useChatContext(s => s.focusComposer);
  const fill = React.useCallback(() => {
    setDraft(text);
    focusComposer();
  }, [setDraft, focusComposer, text]);
  return (
    <li>
      <Button shape="circular" size="small" onClick={fill}>
        {text}
      </Button>
    </li>
  );
}
