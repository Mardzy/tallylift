// The loop of one conversation (#169), reading the newest options at call time so a parent re-render, a new
// client or a new tool list never changes a conversation already under way.
import type * as React from 'react';
import { createChatClient, type ChatClient } from '../../../lib/agent/client';
import { createAgentLoop, type AgentLoop, type LoopEvent } from '../../../lib/agent/loop';
import { AGENT_TOOLS, createToolRegistry } from '../../../lib/agent/tools/registry';
import { addSpend, getApiKey, useCoachStore } from '../../shared/coach';
import type { ChatOptions } from './useChatState';

/** The real client: reads the saved key on every call, so a key added later works at once. */
export const liveClient = (): ChatClient => ({
  send: (request, onText, signal) =>
    createChatClient({ apiKey: getApiKey(), onSpend: addSpend }).send(request, onText, signal),
});
const defaultRegistry = createToolRegistry(AGENT_TOOLS);

export function buildLoop(latest: React.RefObject<ChatOptions>, onEvent: (event: LoopEvent) => void): AgentLoop {
  const { env } = latest.current;
  const registry = () => latest.current.registry ?? defaultRegistry;
  return createAgentLoop({
    client: { send: (...args) => (latest.current.client ?? liveClient()).send(...args) },
    registry: {
      get definitions() {
        return registry().definitions;
      },
      get: name => registry().get(name),
    },
    writes: env.writes,
    store: env.store,
    context: () => latest.current.env.context(),
    model: () => useCoachStore.getState().model,
    onEvent,
  });
}
