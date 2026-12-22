import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActionLine } from './ActionLine';
import { ChatStateProvider } from './ChatContext';
import type { ChatItem } from './items';
import type { ChatState } from './useChatState';

type Action = Extract<ChatItem, { kind: 'action' }>;
const set: Action = {
  key: 'k',
  kind: 'action',
  tool: 'log_sets',
  input: {},
  value: { exercise: 'Bench Press', first: 3, sets: [{ load: '80', reps: '8' }] },
  action: 'a1',
  files: [],
  units: 'metric',
  today: '2026-12-22',
  undone: false,
};

const show = (item: Action, undo = vi.fn()) => {
  const state = { undo } as unknown as ChatState;
  render(
    <ChatStateProvider value={state}>
      <ActionLine item={item} />
    </ChatStateProvider>,
  );
  return undo;
};

afterEach(cleanup);

describe('ActionLine', () => {
  it('says what was written as a status, with an Undo named for it', () => {
    show(set);
    expect(screen.getByRole('status').textContent).toContain('Logged Bench Press 80 kg × 8, set 3');
    expect(screen.getByRole('button', { name: 'Undo Bench Press 80 kg × 8' })).toBeTruthy();
  });

  it('calls undo with its action id', () => {
    const undo = show(set);
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }));
    expect(undo).toHaveBeenCalledWith('a1');
  });

  it('becomes the Undone line: struck through, no button', () => {
    show({ ...set, undone: true });
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Undone')).toBeTruthy();
    expect(screen.getByText(/Logged Bench Press/).closest('del')).not.toBeNull();
  });

  it('says Already undone when it was', () => {
    show({ ...set, undone: true, already: true });
    expect(screen.getByText('Already undone')).toBeTruthy();
  });

  it('shows the stale message in the row and keeps Undo', () => {
    show({ ...set, undoError: 'stale' });
    expect(screen.getByRole('status').textContent).toContain('nothing was undone');
    expect(screen.getByRole('button', { name: /Undo/ })).toBeTruthy();
  });

  it('says something went wrong, not "another device", when Undo crashed', () => {
    show({ ...set, undoError: 'failed' });
    const text = screen.getByRole('status').textContent;
    expect(text).toContain('Something went wrong');
    expect(text).not.toContain('another device');
  });

  it('has no Undo when the write changed nothing', () => {
    show({ ...set, action: null });
    expect(screen.queryByRole('button')).toBeNull();
  });
});
