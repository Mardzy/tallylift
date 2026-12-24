import { describe, expect, it } from 'vitest';
import type { Logs, ParsedLog } from '../../../lib/types';
import { upcomingList } from './upcoming';

const line = { exercise: 'bench', sets: [] };
const log = (session: string, over: Partial<ParsedLog> = {}): ParsedLog => ({
  session,
  status: 'planned',
  plan: [line],
  actual: [],
  ...over,
});

describe('upcomingList', () => {
  it('is empty with no logs or nothing planned ahead', () => {
    expect(upcomingList(undefined, '2026-12-23')).toEqual([]);
    expect(upcomingList({ '2026-12-23': log('Push A'), '2026-12-20': log('Pull A') }, '2026-12-23')).toEqual([]);
  });

  it('lists planned days after today, oldest first, with their session', () => {
    const logs: Logs = { '2026-12-30': log('Pull A'), '2026-12-25': log('Push A') };
    expect(upcomingList(logs, '2026-12-23')).toEqual([
      { date: '2026-12-25', session: 'Push A' },
      { date: '2026-12-30', session: 'Pull A' },
    ]);
  });

  it('leaves out a day that is done or has no plan', () => {
    const logs: Logs = { '2026-12-25': log('Push A', { status: 'done' }), '2026-12-26': log('Pull A', { plan: [] }) };
    expect(upcomingList(logs, '2026-12-23')).toEqual([]);
  });
});
