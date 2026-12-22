import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CancelledLine } from './CancelledLine';
import { ChatStateProvider } from './ChatContext';
import { ConfirmCard } from './ConfirmCard';
import type { ChatItem } from './items';
import { renderItem } from './renderItem';
import type { ChatState } from './useChatState';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;
const proposal: Proposal = {
  key: 'k',
  kind: 'proposal',
  proposal: 'p1',
  reason: 'untyped_numbers',
  state: 'waiting',
  calls: [{ tool: 'log_sets', input: { exercise: 'Bench Press', sets: [{ load: 50, reps: 7 }] } }],
  units: 'metric',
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

describe('ConfirmCard', () => {
  it('shows the pill, the question, why it waits and both buttons', () => {
    show(<ConfirmCard item={proposal} />);
    expect(screen.getByText('Needs your OK')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Log Bench Press 50 kg × 7?' })).toBeTruthy();
    expect(screen.getByText(/You didn't type these numbers/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Log it' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('resumes with apply or cancel for its proposal', () => {
    const resume = show(<ConfirmCard item={proposal} />);
    fireEvent.click(screen.getByRole('button', { name: 'Log it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resume).toHaveBeenNthCalledWith(1, 'p1', 'apply');
    expect(resume).toHaveBeenNthCalledWith(2, 'p1', 'cancel');
  });

  it('disables both buttons while the turn resumes', () => {
    show(<ConfirmCard item={proposal} />, { status: 'working' });
    expect((screen.getByRole('button', { name: 'Log it' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('CancelledLine', () => {
  it('is one muted status line with no buttons', () => {
    show(<CancelledLine item={{ ...proposal, state: 'cancelled' }} />);
    expect(screen.getByRole('status').textContent).toBe('Log Bench Press 50 kg × 7? · Cancelled, nothing changed');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('says Not applied after a failed Apply', () => {
    show(<CancelledLine item={{ ...proposal, state: 'failed' }} />);
    expect(screen.getByRole('status').textContent).toContain('Not applied, nothing changed');
  });
});

describe('renderItem for a proposal', () => {
  it('shows the card while waiting, the Cancelled line after Cancel and nothing once applied', () => {
    show(<>{renderItem(proposal)}</>);
    expect(screen.getByRole('group')).toBeTruthy();
    cleanup();
    show(<>{renderItem({ ...proposal, state: 'cancelled' })}</>);
    expect(screen.getByRole('status')).toBeTruthy();
    cleanup();
    const { container } = render(<>{renderItem({ ...proposal, state: 'applied' })}</>);
    expect(container.innerHTML).toBe('');
  });
});
