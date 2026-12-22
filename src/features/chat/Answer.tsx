import { Body1 } from '@fluentui/react-components';
import { useAnswerStyles } from './useAnswerStyles.styles';

/** The AI coach's words: plain text, no bubble, full width. The text grows as it streams. */
export function Answer({ text, className }: { text: string; className?: string }) {
  return (
    <Body1 as="p" className={useAnswerStyles({ className })}>
      {text}
    </Body1>
  );
}
