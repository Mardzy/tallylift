import { useEventCallback } from '@fluentui/react-components';
import type * as React from 'react';
import type { AgentLoop } from '../../../lib/agent/loop';
import type { ChatItem, ChatStatus } from './items';

/** Start over: whatever the old conversation still reports is ignored, its turn is aborted and its loop dropped. */
export function useNewConversation({
  generationRef,
  abortRef,
  loopRef,
  setItems,
  setStatus,
  setDraft,
}: {
  generationRef: React.RefObject<number>;
  abortRef: React.RefObject<AbortController | null>;
  loopRef: React.RefObject<AgentLoop | null>;
  setItems: (items: ChatItem[]) => void;
  setStatus: (status: ChatStatus) => void;
  setDraft: (draft: string) => void;
}) {
  return useEventCallback(() => {
    generationRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    loopRef.current?.reset();
    loopRef.current = null;
    setItems([]);
    setStatus('idle');
    setDraft('');
  });
}
