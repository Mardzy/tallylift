import { createContext, useContextSelector } from '@fluentui/react-context-selector';

export interface ChatSurfaceContextValue {
  mirrored: boolean;
  /** Whether there are messages, which shows New conversation. */
  hasMessages: boolean;
  onNewConversation: () => void;
  close: () => void;
}

const ChatSurfaceContext = createContext<ChatSurfaceContextValue | undefined>(undefined);

/** Gives `useChatSurfaceContext` its value: see ChatSurface. */
export const ChatSurfaceProvider = ChatSurfaceContext.Provider;

/** One slice of the surface's state. Throws outside the provider: that is a bug. */
export function useChatSurfaceContext<T>(selector: (value: ChatSurfaceContextValue) => T): T {
  return useContextSelector(ChatSurfaceContext, value => {
    if (!value) throw new Error('render inside <ChatSurface>');
    return selector(value);
  });
}
