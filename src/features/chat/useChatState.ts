// The AI coach conversation (#169): every await and store call of the chat lives here (Code rule 5). The loop
// (lib/agent/loop.ts) does the work; this turns its events into `items`, keeps `status`, and invalidates the data
// queries after a write so the screen behind the chat updates. No screen context: nothing is read from the route.
import { useEventCallback } from '@fluentui/react-components';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { ToolRegistry } from '../../../lib/agent/tools/registry';
import type { ChatClient } from '../../../lib/agent/client';
import type { AgentLoop, Decision, LoopEvent, LoopResult } from '../../../lib/agent/loop';
import { CRASHED, type AgentWrites } from '../../../lib/agent/tools/write';
import type { CommandContext, ReadStore } from '../../../lib/commands';
import { invalidateForPath } from '../../data/hooks';
import { useNewConversation } from './useNewConversation';
import { buildLoop } from './buildLoop';
import {
  applyEvent,
  cancelWaiting,
  endOf,
  failUnsettled,
  lastUserText,
  markUndone,
  setProposalState,
  type ChatItem,
  type ChatStatus,
  type NewItem,
  withoutNotices,
} from './items';

/** The data folder side of the chat, which the mount (#174) builds from the open folder. */
export interface ChatEnv {
  writes: AgentWrites;
  store: ReadStore;
  /** Athlete, units and today, read fresh for each message. */
  context: () => CommandContext;
}

export interface ChatOptions {
  /** The data folder side. Any new `env.writes` starts a new conversation and with it a new `env.store`; `env.context`, `client` and `registry` are read at each call. */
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
  /** The composer's text box: #171 puts this ref on it. */
  composerRef: React.RefObject<HTMLElement | null>;
  /** Move focus to the composer (does nothing until it is mounted). */
  focusComposer: () => void;
  send: (text: string) => Promise<void>;
  /** Send the last message again, replacing the error notice. */
  retry: () => Promise<void>;
  /** Abort the turn: writes already applied keep their items. */
  stop: () => void;
  newConversation: () => void;
  resume: (proposal: string, decision: Decision) => Promise<void>;
  undo: (action: string) => Promise<void>;
}

/** The composer's text, its text box (#171 puts `composerRef` on it) and a way to focus it. */
function useComposer() {
  const [draft, setDraft] = React.useState('');
  const composerRef = React.useRef<HTMLElement | null>(null);
  const focusComposer = useEventCallback(() => composerRef.current?.focus());
  return { draft, setDraft, composerRef, focusComposer };
}

export function useChatState(options: ChatOptions): ChatState {
  const queryClient = useQueryClient();
  const [items, setItems] = React.useState<ChatItem[]>([]);
  const itemsRef = React.useRef<ChatItem[]>([]);
  const [status, setStatus] = React.useState<ChatStatus>('idle');
  const composer = useComposer();
  const { setDraft } = composer;
  const keys = React.useRef(0);
  const abortRef = React.useRef<AbortController | null>(null);
  /** The newest options, read when a call is made, so a parent re-render never rebuilds the conversation. */
  const latest = React.useRef(options);
  React.useEffect(() => {
    latest.current = options;
    itemsRef.current = items;
  });
  /** Bumped by a new conversation: whatever an older conversation still reports is ignored. */
  const generationRef = React.useRef(0);
  const loopRef = React.useRef<AgentLoop | null>(null);
  const nextKey = () => `c${++keys.current}`;

  const onEvent = useEventCallback((event: LoopEvent) => {
    setItems(list => applyEvent(list, event, nextKey()));
    if (event.type === 'action') {
      for (const file of event.files) void invalidateForPath(queryClient, file);
    }
  });
  /** The loop of the current conversation, made on first use. */
  const getLoop = (): AgentLoop => {
    const mine = generationRef.current;
    loopRef.current ??= buildLoop(latest, event => {
      if (mine === generationRef.current) onEvent(event);
    });
    return loopRef.current;
  };

  const add = (item: NewItem) => setItems(list => [...list, { ...item, key: nextKey() } as ChatItem]);

  /** Run one loop call and show how it ended. */
  const run = async (work: (signal: AbortSignal) => Promise<LoopResult>) => {
    const mine = generationRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('working');
    const result: LoopResult = await work(controller.signal).catch(() => ({ status: 'error', code: 'unknown' }));
    if (mine !== generationRef.current) return;
    abortRef.current = null;
    const ending = endOf(result);
    if (ending) add(ending);
    setStatus(result.status === 'paused' ? 'paused' : 'idle');
  };

  /** Send a message, or (`replay`) the last one again in place of the error notice. */
  const submit = async (text: string, replay: boolean) => {
    if (!text || abortRef.current) return;
    const loop = getLoop();
    setDraft('');
    // Sending cancels the proposals still waiting, so their cards are done.
    const user: ChatItem = { key: nextKey(), kind: 'user', text };
    setItems(list => (replay ? withoutNotices(list) : [...cancelWaiting(list), user]));
    await run(signal => loop.send(text, signal));
  };
  const send = useEventCallback((text: string) => submit(text.trim(), false));
  const retry = useEventCallback(() => submit(lastUserText(itemsRef.current) ?? '', true));

  const resume = useEventCallback(async (proposal: string, decision: Decision) => {
    if (abortRef.current) return;
    const loop = getLoop();
    if (decision === 'cancel') setItems(list => setProposalState(list, proposal, 'cancelled'));
    await run(signal => loop.resume(proposal, decision, signal));
    // An apply that reported no action did not go through: its failure is already in the transcript.
    setItems(list => failUnsettled(list, proposal));
  });

  const undo = useEventCallback(async (action: string) => {
    const mine = generationRef.current;
    const outcome = await latest.current.env.writes.undo(action).catch(() => ({ ok: false as const, code: CRASHED }));
    if (outcome.ok) {
      for (const file of outcome.files) void invalidateForPath(queryClient, file);
      if (mine === generationRef.current) setItems(list => markUndone(list, action));
    } else if (mine === generationRef.current) {
      add({ kind: 'failed', tool: 'undo', code: outcome.code });
    }
  });

  const stop = useEventCallback(() => abortRef.current?.abort());
  const newConversation = useNewConversation({ generationRef, abortRef, loopRef, setItems, setStatus, setDraft });

  // Another data folder is another conversation.
  const writes = options.env.writes;
  React.useEffect(() => newConversation(), [writes, newConversation]);

  return { items, status, ...composer, send, retry, stop, newConversation, resume, undo };
}
