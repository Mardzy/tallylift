import * as React from 'react';
import { Button } from '../../ui';
import { useOpenAnswerLink } from './useOpenAnswerLink';

/** A button in an answer that opens one screen of the app (#173). */
export function AnswerLink({ label, hash }: { label: string; hash: string }) {
  const open = useOpenAnswerLink();
  const onClick = React.useCallback(() => open(hash), [open, hash]);
  return (
    <Button appearance="transparent" onClick={onClick}>
      {label}
    </Button>
  );
}
