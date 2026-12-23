import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CancelledLine } from './CancelledLine';
import { ChatStateProvider } from './ChatContext';
import { DiffCard } from './DiffCard';
import type { ChatItem } from './items';
import { renderItem } from './renderItem';
import type { ChatState } from './useChatState';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;
const slot = (exercise: string, sets: string) => ({ exercise, sets, rpe: '', notes: '', section: '' });
const session: Proposal = {
  key: 'k',
  kind: 'proposal',
  proposal: 'p1',
  reason: 'confirm_tier',
  state: 'waiting',
  calls: [
    {
      tool: 'upsert_session',
      input: {
        session: 'Pull A',
        name: 'Pull A',
        exercises: [
          { exercise: 'Hammer Curl', sets: 2, reps: { min: 10, max: 10 } },
          { exercise: 'Pull-up', sets: 3, reps: { min: 8, max: 8 } },
        ],
      },
    },
  ],
  details: [
    {
      kind: 'session',
      resolved: {},
      ambiguous: [],
      nameTaken: false,
      before: {
        name: 'Pull A',
        description: '',
        inRotation: true,
        slots: [slot('Cable Curl', '2 x 10'), slot('Pull-up', '3 x AMRAP')],
      },
    },
  ],
  units: 'metric',
};
const rotation: Proposal = {
  ...session,
  calls: [{ tool: 'set_rotation', input: { sessions: ['Pull A', 'Legs', 'Push A'] } }],
  details: [
    {
      kind: 'rotation',
      before: ['Pull A', 'Push A', 'Legs'],
      after: ['Pull A', 'Legs', 'Push A'],
      nextBefore: 'Push A',
      nextAfter: 'Push A',
      unknown: [],
    },
  ],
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

describe('DiffCard', () => {
  it('shows the pill, the question, the lines out and in, and Apply and Cancel', () => {
    show(<DiffCard item={session} />);
    expect(screen.getByText('Needs your OK')).toBeTruthy();
    const card = screen.getByRole('group', { name: 'Change Pull A?' });
    const items = [...card.querySelectorAll('li')].map(li => li.textContent);
    expect(items).toEqual([
      '−Cable Curl · 2 x 10',
      '−Pull-up · 3 x AMRAP',
      '+Hammer Curl · 2 x 10',
      '+Pull-up · 3 x 8',
    ]);
    expect(screen.getByText(/Sets the AI coach can't write/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('shows the AMRAP slot as the file has it, not rewritten', () => {
    show(<DiffCard item={session} />);
    expect(screen.getByText('Pull-up · 3 x AMRAP')).toBeTruthy();
  });

  it('shows the rotation before and after, and where next up lands', () => {
    show(<DiffCard item={rotation} />);
    expect(screen.getByRole('group', { name: 'Change the rotation?' })).toBeTruthy();
    expect(screen.getByText('Pull A → Push A → Legs')).toBeTruthy();
    expect(screen.getByText('Pull A → Legs → Push A')).toBeTruthy();
    expect(screen.getByText('Next up stays Push A.')).toBeTruthy();
  });

  it('says so when the split changed since the card was shown', () => {
    show(<DiffCard item={{ ...session, changed: true }} />);
    expect(screen.getByRole('status').textContent).toContain('This changed since the card was shown');
  });

  it('resumes with apply or cancel for its proposal, and waits while the turn resumes', () => {
    const resume = show(<DiffCard item={session} />);
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resume).toHaveBeenNthCalledWith(1, 'p1', 'apply');
    expect(resume).toHaveBeenNthCalledWith(2, 'p1', 'cancel');
    cleanup();
    show(<DiffCard item={session} />, { status: 'working' });
    expect((screen.getByRole('button', { name: 'Apply' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('is what a waiting session or rotation proposal renders, and its Cancelled line keeps the question', () => {
    show(<>{renderItem(session)}</>);
    expect(screen.getByRole('group', { name: 'Change Pull A?' })).toBeTruthy();
    cleanup();
    show(<CancelledLine item={{ ...rotation, state: 'cancelled' }} />);
    expect(screen.getByRole('status').textContent).toBe('Change the rotation? · Cancelled, nothing changed');
  });
});
