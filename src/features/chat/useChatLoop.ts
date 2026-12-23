import { useEventCallback } from '@fluentui/react-components';
import type { QueryClient } from '@tanstack/react-query';
import type * as React from 'react';
import type { AgentLoop, LoopEvent } from '../../../lib/agent/loop';
import { invalidateForPath } from '../../data/hooks';
import { buildLoop } from './buildLoop';
import { applyEvent, type ChatItem } from './items';
import type { ChatOptions } from './useChatState';

/** The loop of the current conversation, made on first use. Its events become transcript items and refresh the screens. */
export function useChatLoop({
  latest,
  generation,
  loopRef,
  setItems,
  setRunningTool,
  nextKey,
  queryClient,
}: {
  latest: React.RefObject<ChatOptions>;
  /** Bumped by a new conversation: whatever an older conversation still reports is ignored. */
  generation: React.RefObject<number>;
  loopRef: React.RefObject<AgentLoop | null>;
  setItems: React.Dispatch<React.SetStateAction<ChatItem[]>>;
  setRunningTool: (tool: string | null) => void;
  nextKey: () => string;
  queryClient: QueryClient;
}): () => AgentLoop {
  const onEvent = useEventCallback((event: LoopEvent) => {
    if (event.type === 'tool') {
      setRunningTool(event.tool);
      return;
    }
    const { units, today } = latest.current.env.context();
    setItems(list => applyEvent(list, event, nextKey(), { units, today }));
    if (event.type === 'action') {
      for (const file of event.files) void invalidateForPath(queryClient, file);
    }
  });
  return () => {
    const mine = generation.current;
    loopRef.current ??= buildLoop(latest, event => {
      if (mine === generation.current) onEvent(event);
    });
    return loopRef.current;
  };
}
