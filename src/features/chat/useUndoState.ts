import { useEventCallback } from '@fluentui/react-components';
import type { QueryClient } from '@tanstack/react-query';
import type * as React from 'react';
import { CRASHED } from '../../../lib/agent/tools/write';
import { invalidateForPath } from '../../data/hooks';
import { markUndoError, markUndone, type ChatItem } from './items';
import type { ChatOptions } from './useChatState';

/**
 * Undo for the action line (#175): revert it, mark the line Undone and refresh the screens. When it can't: a
 * changed file is `stale`, anything else `failed` (nothing was undone, and the line keeps its Undo); an action
 * the journal no longer has is already undone.
 */
export function useUndoState({
  latest,
  generation,
  queryClient,
  setItems,
}: {
  latest: React.RefObject<ChatOptions>;
  /** Bumped by a new conversation: whatever an older conversation still reports is ignored. */
  generation: React.RefObject<number>;
  queryClient: QueryClient;
  setItems: React.Dispatch<React.SetStateAction<ChatItem[]>>;
}) {
  return useEventCallback(async (action: string) => {
    const mine = generation.current;
    const outcome = await latest.current.env.writes.undo(action).catch(() => ({ ok: false as const, code: CRASHED }));
    if (outcome.ok) {
      for (const file of outcome.files) void invalidateForPath(queryClient, file);
      if (mine === generation.current) setItems(list => markUndone(list, action));
    } else if (mine === generation.current) {
      setItems(list =>
        outcome.code === 'not_found'
          ? markUndone(list, action, true)
          : markUndoError(list, action, outcome.code === 'stale' ? 'stale' : 'failed'),
      );
    }
  });
}
