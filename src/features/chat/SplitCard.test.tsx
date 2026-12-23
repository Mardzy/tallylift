import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatStateProvider } from './ChatContext';
import type { ChatItem } from './items';
import { renderItem } from './renderItem';
import { SplitCard } from './SplitCard';
import type { ChatState } from './useChatState';
import { chatStore } from './useChatStore';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;
const sessions = Array.from({ length: 6 }, (_, i) => ({
  name: `Day ${i + 1}`,
  exercises: [{ exercise: 'Squat', sets: 3, reps: { min: 5, max: 5 }, load: 100 }],
}));
const proposal: Proposal = {
  key: 'k',
  kind: 'proposal',
  proposal: 'p1',
  reason: 'confirm_tier',
  state: 'waiting',
  calls: [{ tool: 'create_split', input: { name: 'Six day', rotation: ['Day 1', 'Day 2'], sessions } }],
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

describe('SplitCard', () => {
  it('names the split and lists every session, its exercises and the rotation', () => {
    show(<SplitCard item={proposal} />);
    expect(screen.getByRole('group', { name: 'Start the split “Six day”?' })).toBeTruthy();
    expect(screen.getByText('6 sessions')).toBeTruthy();
    expect(screen.getAllByText('Squat 3 × 5 at 100 kg')).toHaveLength(6);
    expect(screen.getByText('Day 6')).toBeTruthy();
    expect(screen.getByText('Rotation: Day 1 → Day 2')).toBeTruthy();
  });

  it('shows the descriptions and what Apply also does', () => {
    const input = {
      name: 'S',
      description: 'Lift often',
      rotation: ['A'],
      sessions: [{ name: 'A', description: 'Heavy', exercises: [] }],
    };
    show(<SplitCard item={{ ...proposal, calls: [{ tool: 'create_split', input }] }} />);
    expect(screen.getByText('Lift often')).toBeTruthy();
    expect(screen.getByText('Heavy')).toBeTruthy();
    expect(
      screen.getByText(/Today becomes A unless you have logged a set today. Your current split goes to Saved splits./),
    ).toBeTruthy();
  });

  it('scrolls the sessions as a focusable region, so the buttons stay in view', () => {
    show(<SplitCard item={proposal} />);
    expect(screen.getByRole('region', { name: 'Sessions' }).getAttribute('tabindex')).toBe('0');
  });

  it('applies with Start this split and cancels, through the same resume as any card', () => {
    const resume = show(<SplitCard item={proposal} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start this split' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resume).toHaveBeenNthCalledWith(1, 'p1', 'apply');
    expect(resume).toHaveBeenNthCalledWith(2, 'p1', 'cancel');
  });

  it('is what the transcript shows for a waiting create_split, and nothing else', () => {
    show(<>{renderItem(proposal)}</>);
    expect(screen.getByRole('region', { name: 'Sessions' })).toBeTruthy();
    cleanup();
    show(<>{renderItem({ ...proposal, calls: [{ tool: 'log_sets', input: {} }] })}</>);
    expect(screen.queryByRole('region', { name: 'Sessions' })).toBeNull();
  });
});

describe('Open on the started line', () => {
  it('closes the AI coach and goes to Splits', async () => {
    const { ActionLine } = await import('./ActionLine');
    chatStore.getState().open();
    render(
      <ChatStateProvider value={{ undo: vi.fn() } as unknown as ChatState}>
        <ActionLine
          item={{
            key: 'a',
            kind: 'action',
            tool: 'create_split',
            input: {},
            value: { split: 'Six day', today: true },
            action: 'a1',
            files: [],
            units: 'metric',
            today: '2026-12-22',
            undone: false,
          }}
        />
      </ChatStateProvider>,
    );
    expect(screen.getByRole('status').textContent).toContain('Started the split Six day');
    fireEvent.click(screen.getByRole('button', { name: 'Open in plan editor' }));
    expect(location.hash).toBe('#/splits');
    expect(chatStore.getState().isOpen).toBe(false);
    expect(screen.getByRole('button', { name: 'Undo the split Six day' })).toBeTruthy();
  });
});
