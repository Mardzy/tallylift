import { Body1 } from '@fluentui/react-components';
import { useChatSurfaceContext } from './ChatSurfaceContext';
import { useUserMessageStyles } from './useUserMessageStyles.styles';

/** What the person sent: a bubble on the trailing side (the leading side when left-handed). */
export function UserMessage({ text, className }: { text: string; className?: string }) {
  const mirrored = useChatSurfaceContext(c => c.mirrored);
  const classes = useUserMessageStyles({ mirrored, className });
  return (
    <Body1 as="p" className={classes}>
      {text}
    </Body1>
  );
}
