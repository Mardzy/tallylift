import { describe, expect, it } from 'vitest';
import { weeksSummary } from './weeksSummary';

const plan = (date: string, session: string) => ({ date, session });

describe('weeksSummary', () => {
  it('names the first three and counts the rest', () => {
    const plans = [
      plan('2026-12-23', 'Legs'),
      plan('2026-12-25', 'Pull A'),
      plan('2026-12-28', 'Push A'),
      plan('2026-12-30', 'Legs'),
    ];
    expect(weeksSummary(plans)).toBe('Adds 4 sessions: Wed 23 Legs, Fri 25 Pull A, Mon 28 Push A and 1 more.');
    expect(weeksSummary(plans.slice(0, 1))).toBe('Adds 1 session: Wed 23 Legs.');
  });
});
