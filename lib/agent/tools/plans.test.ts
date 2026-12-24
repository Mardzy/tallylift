import { describe, expect, it } from 'vitest';
import type { PlanChange } from '../../store/fs-store.ts';
import { PLAN_REASONS } from './plans.ts';

// Every reason a plan command can put in `detail.reason` (`exists` is reported as `taken`).
const REASONS: (Exclude<PlanChange, 'done' | 'no_plan' | 'exists'> | 'taken')[] = ['taken', 'has_sets', 'has_other'];

describe('PLAN_REASONS', () => {
  it.each(REASONS)('explains %s', reason => {
    expect(PLAN_REASONS).toMatch(new RegExp(`${reason}: \\S`));
  });

  it('says activities, with or without notes, do not block a plan', () => {
    expect(PLAN_REASONS).toContain('with or without notes');
  });
});
