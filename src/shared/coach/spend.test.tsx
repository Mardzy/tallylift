import { beforeEach, describe, expect, it } from 'vitest';
import { totalSpend, toSpend, withSpend } from './spend';
import { addSpend, COACH_KEY, toCoachState, useCoachStore } from './useCoachStore';

describe('withSpend', () => {
  it('adds up by month and remembers the first day', () => {
    let spend = withSpend(toSpend(null), 0.5, new Date(2026, 11, 30));
    spend = withSpend(spend, 0.25, new Date(2026, 11, 31));
    spend = withSpend(spend, 1, new Date(2027, 0, 1));
    expect(spend).toEqual({ months: { '2026-12': 0.75, '2027-01': 1 }, since: '2026-12-30' });
    expect(totalSpend(spend.months)).toBeCloseTo(1.75);
  });

  it('ignores nothing and nonsense', () => {
    const none = toSpend(null);
    for (const usd of [0, -1, NaN, Infinity]) expect(withSpend(none, usd, new Date())).toBe(none);
  });
});

describe('toSpend', () => {
  it('drops what is damaged', () => {
    expect(toSpend({ months: { '2026-12': 1, x: 2, '2026-11': 'a' }, since: 4 })).toEqual({
      months: { '2026-12': 1 },
      since: null,
    });
    expect(toSpend('no')).toEqual({ months: {}, since: null });
  });
});

describe('addSpend', () => {
  beforeEach(() => {
    localStorage.clear();
    useCoachStore.setState(toCoachState(null));
  });

  it('keeps the totals on the device, with the other coach settings', () => {
    addSpend(0.5, new Date(2026, 11, 30));
    expect(useCoachStore.getState().spend.months).toEqual({ '2026-12': 0.5 });
    expect(localStorage.getItem(COACH_KEY)).toContain('2026-12');
  });
});
