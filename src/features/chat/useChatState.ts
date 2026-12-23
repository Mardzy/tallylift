// The AI coach conversation (#169): every await and store call of the chat lives here (Code rule 5). The loop
// (lib/agent/loop.ts) does the work; this turns its events into `items`, keeps `status`, and invalidates the data
// queries after a write so the screen behind the chat updates. No screen context: nothing is read from the route.
import { useEventCallback } from '@fluentui/react-components';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { ToolRegistry } from '../../../lib/agent/tools/registry';
import type { ChatClient } from '../../../lib/agent/client';
import type { AgentLoop, Decision, LoopResult } from '../../../lib/agent/loop';
import type { AgentWrites } from '../../../lib/agent/tools/write';
import type { CommandContext, ReadStore } from '../../../lib/commands';
import { useChatLoop } from './useChatLoop';
import { useProposalCardsState } from './useProposalCardsState';
import { useUndoState } from './useUndoState';
import {
  cancelWaiting,
  endOf,
  failUnsettled,
  lastUserText,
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
  /** The tool call the loop is running now, or null (the working line names it). */
  runningTool: string | null;
  /** The composer's text, so suggestion chips can fill it. */
  draft: string;
  setDraft: (text: string) => void;
  /** The composer's text box: #171 puts this ref on it. */
  composerRef: React.RefObject<HTMLElement | null>;
  /** Move focus to the composer (does nothing until it is mounted). */
  focusComposer: () => void;
  send: (text: string) => Promise<void>;
  /** Try again: after an error, ask Claude again; after a refused command, send the last message once more. */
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
  const [runningTool, setRunningTool] = React.useState<string | null>(null);
  const composer = useComposer();
  const { setDraft } = composer;
  const keys = React.useRef(0);
  const abort = React.useRef<AbortController | null>(null);
  /** The newest options, read when a call is made, so a parent re-render never rebuilds the conversation. */
  const latest = React.useRef(options);
  React.useEffect(() => {
    latest.current = options;
    itemsRef.current = items;
  });
  /** Bumped by a new conversation: whatever an older conversation still reports is ignored. */
  const generation = React.useRef(0);
  const loopRef = React.useRef<AgentLoop | null>(null);
  const nextKey = () => `c${++keys.current}`;

  const getLoop = useChatLoop({ latest, generation, loopRef, setItems, setRunningTool, nextKey, queryClient });

  const { fill: fillCards, guardFor } = useProposalCardsState({ latest, generation, setItems });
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
    setRunningTool(null);
    const ending = endOf(result);
    if (ending) add(ending);
    if (result.status === 'paused') await fillCards(result.proposals, mine);
    setStatus(result.status === 'paused' ? 'paused' : 'idle');
  };

  const send = useEventCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || abort.current) return;
    const loop = getLoop();
    setDraft('');
    // Sending cancels the proposals still waiting, so their cards are done.
    setItems(list => [...cancelWaiting(withoutNotices(list)), { key: nextKey(), kind: 'user', text: trimmed }]);
    await run(signal => loop.send(trimmed, signal));
  });

  const retry = useEventCallback(async () => {
    const last = itemsRef.current.at(-1);
    if (last?.kind !== 'error') return send(lastUserText(itemsRef.current) ?? '');
    if (abort.current) return;
    const loop = getLoop();
    setItems(list => withoutNotices(list));
    await run(signal => loop.retry(signal));
  });

  const resume = useEventCallback(async (proposal: string, decision: Decision) => {
    if (abort.current) return;
    const loop = getLoop();
    const card = itemsRef.current.find(i => i.kind === 'proposal' && i.proposal === proposal);
    // Delete removes what the file holds when it runs, so the loop checks the card inside the write's own step.
    const check = decision === 'apply' && card?.kind === 'proposal' ? guardFor(card) : null;
    if (decision === 'cancel') setItems(list => setProposalState(list, proposal, 'cancelled'));
    const from = itemsRef.current.length;
    await run(signal => loop.resume(proposal, decision, signal, check?.guard));
    // An apply that reported no action did not go through: its failure is already in the transcript.
    if (!check?.kept()) setItems(list => failUnsettled(list, proposal, from));
    // The pressed button left the page with its card: keep the person's place by going back to the composer.
    composer.focusComposer();
  });

  const undo = useUndoState({ latest, generation, queryClient, setItems });

  const stop = useEventCallback(() => abort.current?.abort());
  const newConversation = useEventCallback(() => {
    generation.current++;
    abort.current?.abort();
    abort.current = null;
    loopRef.current?.reset();
    loopRef.current = null;
    setItems([]);
    setStatus('idle');
    setRunningTool(null);
    setDraft('');
  });

  // Another data folder is another conversation.
  const writes = options.env.writes;
  React.useEffect(() => newConversation(), [writes, newConversation]);

  return { items, status, runningTool, ...composer, send, retry, stop, newConversation, resume, undo };
}
