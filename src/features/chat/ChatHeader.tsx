import { Subtitle1 } from '@fluentui/react-components';
import { Button } from '../../ui';
import { CloseIcon } from './CloseIcon';
import { NewConversationIcon } from './NewConversationIcon';
import { strings } from './strings';
import { useChatSurfaceContext } from './ChatSurfaceContext';
import { useChatHeaderStyles } from './useChatHeaderStyles.styles';

/** The title, New conversation (once there are messages) and Close. Left-handed mode mirrors it. */
export function ChatHeader({ className }: { className?: string }) {
  const mirrored = useChatSurfaceContext(c => c.mirrored);
  const hasMessages = useChatSurfaceContext(c => c.hasMessages);
  const onNewConversation = useChatSurfaceContext(c => c.onNewConversation);
  const close = useChatSurfaceContext(c => c.close);
  const classes = useChatHeaderStyles({ mirrored, className });
  return (
    <header className={classes.root}>
      <Subtitle1 as="h2" className={classes.title}>
        {strings.title}
      </Subtitle1>
      {hasMessages && (
        <Button
          appearance="subtle"
          aria-label={strings.newConversation}
          icon={<NewConversationIcon />}
          onClick={onNewConversation}
        />
      )}
      <Button appearance="subtle" aria-label={strings.close} icon={<CloseIcon />} onClick={close} />
    </header>
  );
}
