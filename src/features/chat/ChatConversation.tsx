import { ChatComposer } from './ChatComposer';
import { useChatContext } from './ChatContext';
import { EmptyChat } from './EmptyChat';
import { Transcript } from './Transcript';
import { useChatConversationStyles } from './useChatConversationStyles.styles';

/** What the surface holds: the empty chat or the transcript above the composer. */
export function ChatConversation() {
  const empty = useChatContext(s => s.items.length === 0);
  const classes = useChatConversationStyles();
  return (
    <div className={classes.root}>
      <div className={classes.main}>{empty ? <EmptyChat /> : <Transcript />}</div>
      <ChatComposer />
    </div>
  );
}
