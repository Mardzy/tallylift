import { describe, expect, it } from 'vitest';
import type { ReviewLift } from '../../../lib/types';
import { analysisBlocks, busiestWeek, decisionTone, groupLifts, totalSessions, trendTone } from './reviewModel';

const lift = (id: string, session: string): ReviewLift => ({
  id,
  name: id,
  kit: '',
  side: '',
  session,
  times: 2,
  first: { set: '50 × 8', date: 'Dec 1' },
  latest: { set: '55 × 8', date: 'Dec 8' },
  trend: 'up',
});

describe('analysisBlocks', () => {
  it('turns consecutive bullets into one list and keeps paragraphs apart', () => {
    expect(
      analysisBlocks([
        { text: 'One', bullet: false },
        { text: 'a', bullet: true },
        { text: 'b', bullet: true },
        { text: 'Two', bullet: false },
        { text: 'c', bullet: true },
      ]),
    ).toEqual([
      { kind: 'text', text: 'One' },
      { kind: 'list', items: ['a', 'b'] },
      { kind: 'text', text: 'Two' },
      { kind: 'list', items: ['c'] },
    ]);
  });
});

describe('weeks', () => {
  const weeks = [
    { week: 'W49', sessions: 0 },
    { week: 'W50', sessions: 3 },
  ];
  it('adds the sessions and finds the busiest week, at least 1', () => {
    expect(totalSessions(weeks)).toBe(3);
    expect(busiestWeek(weeks)).toBe(3);
    expect(busiestWeek([])).toBe(1);
  });
});

describe('groupLifts', () => {
  it('groups by session in order of first appearance', () => {
    const groups = groupLifts([lift('a', 'Push A'), lift('b', 'Pull A'), lift('c', 'Push A')]);
    expect(groups.map(g => [g.session, g.lifts.map(l => l.id)])).toEqual([
      ['Push A', ['a', 'c']],
      ['Pull A', ['b']],
    ]);
  });
});

describe('tones', () => {
  it('colours a decision by its first word', () => {
    expect(decisionTone('applied 2026-12-10')).toBe('success');
    expect(decisionTone('Accepted')).toBe('success');
    expect(decisionTone('declined')).toBe('danger');
    expect(decisionTone('undecided')).toBe('subtle');
    expect(decisionTone('later')).toBe('warning');
  });

  it('colours a trend', () => {
    expect([trendTone('up'), trendTone('flat'), trendTone('down')]).toEqual(['success', 'informative', 'danger']);
  });
});
