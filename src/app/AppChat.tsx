import type * as React from 'react';
import { ChatFrame } from '../features/chat';
import { useChatEnv } from './useChatEnv';

/** The screens with the AI coach beside them, once the open data folder gives the coach something to work on. */
export function AppChat({ children }: { children: React.ReactNode }) {
  const env = useChatEnv();
  return <ChatFrame env={env}>{children}</ChatFrame>;
}
