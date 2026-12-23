import { Body1 } from '@fluentui/react-components';
import * as React from 'react';
import { AnswerLink } from './AnswerLink';
import { parseAnswer } from './answerLinks';
import { useAnswerStyles } from './useAnswerStyles.styles';

/**
 * The AI coach's words: plain text, no bubble, full width. The text grows as it streams. A Markdown link to a screen
 * of the app becomes a button that opens it; any other link shows only its label (#173).
 */
export function Answer({ text, className }: { text: string; className?: string }) {
  const parts = React.useMemo(() => parseAnswer(text), [text]);
  return (
    <Body1 as="p" className={useAnswerStyles({ className })}>
      {parts.map((part, i) =>
        part.kind === 'text' ? (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        ) : (
          <AnswerLink key={i} label={part.label} hash={part.hash} />
        ),
      )}
    </Body1>
  );
}
