import { useChatContext } from './ChatContext';
import { ChatConversation } from './ChatConversation';
import { ChatSurface } from './ChatSurface';

/** The surface with the conversation in it, wired to the conversation state (#174). Needs a `ChatProvider`. */
export function ChatAssembly() {
  const hasMessages = useChatContext(s => s.items.length > 0);
  const newConversation = useChatContext(s => s.newConversation);
  return (
    <ChatSurface hasMessages={hasMessages} onNewConversation={newConversation}>
      <ChatConversation />
    </ChatSurface>
  );
}
