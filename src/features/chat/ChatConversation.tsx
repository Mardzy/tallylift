import { useCoachStore } from '../../shared/coach';
import { ChatComposer } from './ChatComposer';
import { useChatContext } from './ChatContext';
import { EmptyChat } from './EmptyChat';
import { NoKeyChat } from './NoKeyChat';
import { Transcript } from './Transcript';
import { useChatConversationStyles } from './useChatConversationStyles.styles';

/** What the surface holds: the empty chat or the transcript above the composer; with no key, the setup pitch alone, even mid-conversation. */
export function ChatConversation() {
  const empty = useChatContext(s => s.items.length === 0);
  const hasKey = useCoachStore(s => s.apiKey !== null);
  const loading = useCoachStore(s => s.keyStatus === 'loading');
  const classes = useChatConversationStyles();
  // The key is being read from the device: show neither the pitch nor the composer for a moment.
  if (loading && !hasKey) return <div className={classes.root} />;
  if (!hasKey) {
    return (
      <div className={classes.root}>
        <div className={classes.main}>
          <NoKeyChat />
        </div>
      </div>
    );
  }
  return (
    <div className={classes.root}>
      <div className={classes.main}>{empty ? <EmptyChat /> : <Transcript />}</div>
      <ChatComposer />
    </div>
  );
}
