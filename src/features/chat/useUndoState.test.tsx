import { act, renderHook } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import type * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { UndoOutcome } from '../../../lib/agent/undo';
import type { ChatItem } from './items';
import type { ChatOptions } from './useChatState';
import { useUndoState } from './useUndoState';

const line: ChatItem = {
  key: 'k',
  kind: 'action',
  tool: 'log_sets',
  input: {},
  action: 'a1',
  files: [],
  units: 'metric',
  today: '2026-12-22',
  undone: false,
};

/** The hook over a fake `undo` that answers `outcome` (or throws), and the items it leaves. */
function setup(outcome: UndoOutcome | Error) {
  let items: ChatItem[] = [line];
  const undo = vi.fn(async () => {
    if (outcome instanceof Error) throw outcome;
    return outcome;
  });
  const latest = { current: { env: { writes: { undo } } } } as unknown as React.RefObject<ChatOptions>;
  const generation = { current: 0 };
  const setItems = (update: React.SetStateAction<ChatItem[]>) => {
    items = typeof update === 'function' ? update(items) : update;
  };
  const { result } = renderHook(() => useUndoState({ latest, generation, queryClient: new QueryClient(), setItems }));
  return { run: () => act(() => result.current('a1')), items: () => items, generation };
}

describe('useUndoState', () => {
  it('marks the line Undone when the revert worked', async () => {
    const s = setup({ ok: true, files: [] });
    await s.run();
    expect(s.items()[0]).toMatchObject({ undone: true });
  });

  it('marks a changed file stale and keeps Undo', async () => {
    const s = setup({ ok: false, code: 'stale', path: 'p' });
    await s.run();
    expect(s.items()[0]).toMatchObject({ undone: false, undoError: 'stale' });
  });

  it('marks a crash failed, not stale', async () => {
    const s = setup(new Error('boom'));
    await s.run();
    expect(s.items()[0]).toMatchObject({ undone: false, undoError: 'failed' });
  });

  it('marks an action the journal no longer has as already undone', async () => {
    const s = setup({ ok: false, code: 'not_found' });
    await s.run();
    expect(s.items()[0]).toMatchObject({ undone: true, already: true });
  });

  it('ignores the answer in a conversation that has been replaced', async () => {
    const s = setup({ ok: true, files: [] });
    const pending = s.run();
    s.generation.current++;
    await pending;
    expect(s.items()[0]).toMatchObject({ undone: false });
  });
});
