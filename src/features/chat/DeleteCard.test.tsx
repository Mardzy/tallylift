import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatStateProvider } from './ChatContext';
import { DeleteCard } from './DeleteCard';
import type { ChatItem } from './items';
import { renderItem } from './renderItem';
import type { ChatState } from './useChatState';
import { CancelledLine } from './CancelledLine';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;
const base: Proposal = {
  key: 'k',
  kind: 'proposal',
  proposal: 'p1',
  reason: 'confirm_tier',
  state: 'waiting',
  calls: [{ tool: 'delete_set', input: { date: '2026-12-11', exercise: 'Underhand Lat Pulldown', set: 3 } }],
  details: [{ kind: 'set', exercise: 'Underhand Lat Pulldown', set: { load: 50, unit: 'kg', reps: 7 } }],
  units: 'metric',
  today: '2026-12-11',
};
const split: Proposal = {
  ...base,
  calls: [{ tool: 'delete_split', input: { split: 'upper lower' } }],
  details: [{ kind: 'split', title: 'Upper lower', sessions: ['Upper', 'Lower'] }],
};
const entry: Proposal = {
  ...base,
  calls: [{ tool: 'delete_entry', input: { kind: 'measurements', date: '2026-12-11' } }],
  details: [{ kind: 'measurements', unit: 'cm', values: [{ name: 'waist', value: 86 }] }],
};

const show = (node: React.ReactNode, state: Partial<ChatState> = {}) => {
  const resume = vi.fn();
  render(
    <ChatStateProvider value={{ resume, status: 'paused', ...state } as unknown as ChatState}>
      {node}
    </ChatStateProvider>,
  );
  return resume;
};

afterEach(cleanup);

describe('DeleteCard', () => {
  it('shows the danger pill, what goes, a Delete button and Cancel', () => {
    show(<DeleteCard item={base} />);
    expect(screen.getByText('Delete · needs your OK')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Delete set 3?' })).toBeTruthy();
    expect(screen.getByText('Underhand Lat Pulldown: 50 kg × 7, today.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete' }).querySelector('svg')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('renders a split body and a measurement body of its own', () => {
    show(<DeleteCard item={split} />);
    expect(screen.getByRole('group', { name: 'Delete the Upper lower split?' })).toBeTruthy();
    expect(screen.getByText('Sessions: Upper, Lower.')).toBeTruthy();
    cleanup();
    show(<DeleteCard item={entry} />);
    expect(screen.getByRole('group', { name: "Delete today's waist?" })).toBeTruthy();
    expect(screen.getByText('86 cm, today.')).toBeTruthy();
  });

  it('says so when the card was refreshed because what it showed had changed', () => {
    show(<DeleteCard item={{ ...base, changed: true }} />);
    expect(screen.getByText(/This changed since the card was shown/)).toBeTruthy();
    cleanup();
    show(<DeleteCard item={base} />);
    expect(screen.queryByText(/This changed since/)).toBeNull();
  });

  it('resumes with apply on Delete and cancel on Cancel, and waits while the turn runs', () => {
    const resume = show(<DeleteCard item={base} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resume).toHaveBeenNthCalledWith(1, 'p1', 'apply');
    expect(resume).toHaveBeenNthCalledWith(2, 'p1', 'cancel');
    cleanup();
    show(<DeleteCard item={base} />, { status: 'working' });
    expect((screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('is what a waiting delete proposal renders as; Cancel leaves the Cancelled line with its title', () => {
    show(<>{renderItem(base)}</>);
    expect(screen.getByText('Delete · needs your OK')).toBeTruthy();
    cleanup();
    show(<CancelledLine item={{ ...base, state: 'cancelled' }} />);
    expect(screen.getByRole('status').textContent).toBe('Delete set 3? · Cancelled, nothing changed');
  });
});
