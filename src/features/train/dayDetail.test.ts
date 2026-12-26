import { describe, expect, it } from 'vitest';
import type { Logs } from '../../../lib/types';
import { dayDetail } from './dayDetail';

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

describe('dayDetail', () => {
  it('says what the day holds and where it opens', () => {
    expect(dayDetail(logs, '2026-12-08', TODAY)).toMatchObject({ state: 'done', href: '#/history/2026-12-08' });
    expect(dayDetail(logs, '2026-12-09', TODAY)).toMatchObject({ state: 'notDone', href: '#/history/2026-12-09' });
    expect(dayDetail(logs, TODAY, TODAY)).toMatchObject({ state: 'empty', href: '#/today' });
    expect(dayDetail(logs, '2026-12-14', TODAY)).toMatchObject({
      state: 'planned',
      session: 'Push A',
      exercises: ['Cable Curl'],
      href: null,
      activityHref: null,
    });
    expect(dayDetail(logs, '2026-12-10', TODAY)).toMatchObject({ state: 'notDone', session: 'Pull A' });
    expect(dayDetail(logs, TODAY, TODAY).activityHref).toBe(`#/history/${TODAY}`);
  });
});
