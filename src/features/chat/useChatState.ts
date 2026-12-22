// The AI coach conversation (#169): every await and store call of the chat lives here (Code rule 5). The loop
// (lib/agent/loop.ts) does the work; this turns its events into `items`, keeps `status`, and invalidates the data
// queries after a write so the screen behind the chat updates. No screen context: nothing is read from the route.
import { useEventCallback } from '@fluentui/react-components';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { createChatClient, type ChatClient } from '../../../lib/agent/client';
import { createAgentLoop, type Decision, type LoopEvent, type LoopResult } from '../../../lib/agent/loop';
import { AGENT_TOOLS, createToolRegistry, type ToolRegistry } from '../../../lib/agent/tools/registry';
import { CRASHED, type AgentWrites } from '../../../lib/agent/tools/write';
import type { CommandContext, ReadStore } from '../../../lib/commands';
import { invalidateForPath } from '../../data/hooks';
import { getApiKey, useCoachStore } from '../../shared/coach';
import {
  applyEvent,
  endOf,
  failUnsettled,
  markUndone,
  setProposalState,
  type ChatItem,
  type ChatStatus,
  type NewItem,
} from './items';

/** The data folder side of the chat, which the mount (#174) builds from the open folder. */
export interface ChatEnv {
  writes: AgentWrites;
  store: ReadStore;
  /** Athlete, units and today, read fresh for each message. */
  context: () => CommandContext;
}

export interface ChatOptions {
  env: ChatEnv;
  /** Tests pass a fake; the default reads the saved key on every call, so a key added later works at once. */
  client?: ChatClient;
  registry?: ToolRegistry;
}

export interface ChatState {
  items: ChatItem[];
  status: ChatStatus;
  /** The composer's text, so suggestion chips can fill it. */
  draft: string;
  setDraft: (text: string) => void;
  send: (text: string) => Promise<void>;
  /** Abort the turn: writes already applied keep their items. */
  stop: () => void;
  newConversation: () => void;
  resume: (proposal: string, decision: Decision) => Promise<void>;
  undo: (action: string) => Promise<void>;
}

const liveClient = (): ChatClient => ({
  send: (request, onText, signal) => createChatClient({ apiKey: getApiKey() }).send(request, onText, signal),
});
const defaultRegistry = createToolRegistry(AGENT_TOOLS);

export function useChatState({ env, client, registry }: ChatOptions): ChatState {
  const queryClient = useQueryClient();
  const [items, setItems] = React.useState<ChatItem[]>([]);
  const [status, setStatus] = React.useState<ChatStatus>('idle');
  const [draft, setDraft] = React.useState('');
  const keys = React.useRef(0);
  const abort = React.useRef<AbortController | null>(null);
  /** Bumped by a new conversation, so a turn still ending from before changes nothing. */
  const generation = React.useRef(0);
  const nextKey = () => `c${++keys.current}`;

  const onEvent = useEventCallback((event: LoopEvent) => {
    setItems(list => applyEvent(list, event, nextKey()));
    if (event.type === 'action') {
      for (const file of event.files) void invalidateForPath(queryClient, file);
    }
  });
  const loop = React.useMemo(
    () =>
      createAgentLoop({
        client: client ?? liveClient(),
        registry: registry ?? defaultRegistry,
        writes: env.writes,
        store: env.store,
        context: env.context,
        model: () => useCoachStore.getState().model,
        onEvent: event => onEvent(event),
      }),
    [client, registry, env, onEvent],
  );

  const add = (item: NewItem) => setItems(list => [...list, { ...item, key: nextKey() } as ChatItem]);

  /** Run one loop call and show how it ended. */
  const run = async (work: (signal: AbortSignal) => Promise<LoopResult>) => {
    const mine = generation.current;
    const controller = new AbortController();
    abort.current = controller;
    setStatus('working');
    const result: LoopResult = await work(controller.signal).catch(() => ({ status: 'error', code: 'unknown' }));
    if (mine !== generation.current) return;
    abort.current = null;
    const ending = endOf(result);
    if (ending) add(ending);
    setStatus(result.status === 'paused' ? 'paused' : 'idle');
  };

  const send = useEventCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || status === 'working') return;
    setDraft('');
    add({ kind: 'user', text: trimmed });
    await run(signal => loop.send(trimmed, signal));
  });

  const resume = useEventCallback(async (proposal: string, decision: Decision) => {
    if (status === 'working') return;
    if (decision === 'cancel') setItems(list => setProposalState(list, proposal, 'cancelled'));
    await run(signal => loop.resume(proposal, decision, signal));
    // An apply that reported no action did not go through: its failure is already in the transcript.
    setItems(list => failUnsettled(list, proposal));
  });

  const undo = useEventCallback(async (action: string) => {
    const outcome = await env.writes.undo(action).catch(() => ({ ok: false as const, code: CRASHED }));
    if (outcome.ok) {
      setItems(list => markUndone(list, action));
      for (const file of outcome.files) void invalidateForPath(queryClient, file);
    } else {
      add({ kind: 'failed', tool: 'undo', code: outcome.code });
    }
  });

  const stop = useEventCallback(() => abort.current?.abort());
  const newConversation = useEventCallback(() => {
    generation.current++;
    abort.current?.abort();
    abort.current = null;
    loop.reset();
    setItems([]);
    setStatus('idle');
    setDraft('');
  });

  return { items, status, draft, setDraft, send, stop, newConversation, resume, undo };
}
