import { describe, expect, it } from 'vitest';
import { PLAN_REASONS } from './plans.ts';

describe('PLAN_REASONS', () => {
  it('explains every reason a plan change is refused for', () => {
    for (const reason of ['taken', 'has_sets', 'has_other']) expect(PLAN_REASONS).toContain(`${reason}:`);
  });
});
