import { describe, expect, it } from 'vitest';
import type { Logs } from '../../../lib/types';
import { monthDays, shiftMonth, weekdayOf } from './monthDays';

const line = { exercise: 'Cable Curl', sets: [{ load: '20', reps: '10' }] };
const day = (over: Partial<Logs[string]>): Logs[string] => ({
  session: 'Pull A',
  status: 'planned',
  plan: [line],
  actual: [],
  ...over,
});
const logs: Logs = {
  '2026-12-08': day({ status: 'done', actual: [line] }),
  '2026-12-09': day({}),
  '2026-12-10': day({ status: 'skipped' }),
  '2026-12-12': day({ session: 'Cardio', status: 'done', plan: [], activities: [] }),
  '2026-12-14': day({ session: 'Push A' }),
};
const TODAY = '2026-12-11';

describe('monthDays', () => {
  it('lays out December 2026 from its Tuesday, with a mark for what each day holds', () => {
    const month = monthDays('2026-12', logs, TODAY);
    expect(month.blanks).toBe(1);
    expect(month.days).toHaveLength(31);
    expect(month.days[7]).toMatchObject({ date: '2026-12-08', done: 'Pull A', planned: null });
    expect(month.days[8]).toMatchObject({ planned: 'Pull A', missed: true });
    expect(month.days[9]).toMatchObject({ planned: 'Pull A', missed: true }); // skipped
    expect(month.days[13]).toMatchObject({ missed: false });
    expect(month.days[10]).toMatchObject({ today: true });
    expect(month.days[13]).toMatchObject({ planned: 'Push A', weekdayIndex: 0 });
  });

  it('steps months across a year, and knows February', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(monthDays('2028-02', {}, TODAY).days).toHaveLength(29);
    expect(weekdayOf('2027-01-03')).toBe(6);
  });
});
