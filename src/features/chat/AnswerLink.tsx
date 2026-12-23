import * as React from 'react';
import { Button } from '../../ui';
import { answerLinkStrings } from './strings';
import { useAnswerLinkStyles } from './useAnswerLinkStyles.styles';
import { useOpenAnswerLink } from './useOpenAnswerLink';

/** A button in an answer that opens one screen of the app (#173). Its name says it goes to a screen. */
export function AnswerLink({ label, hash }: { label: string; hash: string }) {
  const open = useOpenAnswerLink();
  const onClick = React.useCallback(() => open(hash), [open, hash]);
  return (
    <Button
      appearance="transparent"
      aria-label={answerLinkStrings.named({ label })}
      className={useAnswerLinkStyles({})}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
