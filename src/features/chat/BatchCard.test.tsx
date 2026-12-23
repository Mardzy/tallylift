import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BatchCard } from './BatchCard';
import { ChatStateProvider } from './ChatContext';
import type { ChatItem } from './items';
import { renderItem } from './renderItem';
import type { ChatState } from './useChatState';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;
const set = (reps: number) => ({
  tool: 'log_sets',
  input: { exercise: 'Cable Curl', sets: [{ load: 20, reps }] },
});
const item: Proposal = {
  key: 'k',
  kind: 'proposal',
  proposal: 'p1',
  reason: 'write_cap',
  state: 'waiting',
  calls: Array.from({ length: 12 }, (_, i) => set(i + 1)),
  units: 'metric',
};

const show = (node: React.ReactNode) => {
  const resume = vi.fn();
  render(<ChatStateProvider value={{ resume, status: 'paused' } as unknown as ChatState}>{node}</ChatStateProvider>);
  return resume;
};

afterEach(cleanup);

describe('BatchCard', () => {
  it('is titled by the count and lists every change in a region that can scroll', () => {
    show(<BatchCard item={item} />);
    expect(screen.getByRole('group', { name: '12 more changes' })).toBeTruthy();
    expect(screen.getByText('Needs your OK')).toBeTruthy();
    const list = screen.getByRole('region', { name: 'More changes' });
    expect(list.getAttribute('tabindex')).toBe('0');
    expect(list.querySelectorAll('li')).toHaveLength(12);
    expect(screen.getByText('Log Cable Curl 20 kg × 12')).toBeTruthy();
    expect(screen.getByText(/One message can write 20 things/)).toBeTruthy();
  });

  it('is not an error: no alert', () => {
    show(<BatchCard item={item} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Apply and Cancel resume the proposal', () => {
    const resume = show(<BatchCard item={item} />);
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resume.mock.calls).toEqual([
      ['p1', 'apply'],
      ['p1', 'cancel'],
    ]);
  });

  it('says it changed when the card was refreshed', () => {
    show(<BatchCard item={{ ...item, changed: true }} />);
    expect(screen.getByRole('status').textContent).toContain('This changed since the card was shown');
  });

  it('is the card renderItem gives a write_cap proposal, even one holding deletes, and its Cancelled line keeps the count', () => {
    const withDelete: Proposal = {
      ...item,
      calls: [{ tool: 'delete_set', input: { exercise: 'Cable Curl', set: 1 } }, set(3)],
    };
    show(<>{renderItem(withDelete)}</>);
    expect(screen.getByRole('group', { name: '2 more changes' })).toBeTruthy();
    cleanup();
    show(<>{renderItem({ ...withDelete, state: 'cancelled' })}</>);
    expect(screen.getByRole('status').textContent).toBe('2 more changes · Cancelled, nothing changed');
  });

  it('says a failed Apply that left some writes behind is not "nothing changed"', () => {
    show(<>{renderItem({ ...item, state: 'failed', partial: true })}</>);
    expect(screen.getByRole('status').textContent).toBe('12 more changes · Partly applied, check your log');
    cleanup();
    show(<>{renderItem({ ...item, state: 'failed' })}</>);
    expect(screen.getByRole('status').textContent).toBe('12 more changes · Not applied, nothing changed');
  });
});
