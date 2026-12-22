import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useChatState, type ChatOptions, type ChatState } from './useChatState';

const ChatContext = createContext<ChatState | undefined>(undefined);

/** One slice of the conversation. Throws outside the provider: that is a bug. */
export function useChatContext<T>(selector: (state: ChatState) => T): T {
  return useContextSelector(ChatContext, value => {
    if (!value) throw new Error('wrap the AI coach in <ChatProvider>');
    return selector(value);
  });
}

/** Holds the conversation for everything inside it. Mounted once by the app (#174). */
export function ChatProvider({ children, ...options }: ChatOptions & { children: React.ReactNode }) {
  const state = useChatState(options);
  return <ChatContext.Provider value={state}>{children}</ChatContext.Provider>;
}

/** Gives the conversation a ready-made state. For tests and previews of what the transcript shows. */
export const ChatStateProvider = ChatContext.Provider;
