import { describe, expect, it } from 'vitest';
import type { PlanIssue } from '../../../lib/templates';
import { strings } from './strings';

describe('strings.issue', () => {
  it('has text for every code, with the names filled in', () => {
    const issues: PlanIssue[] = [
      { code: 'session-name-missing', params: {} },
      { code: 'session-name-invalid', params: { name: 'A|B' } },
      { code: 'session-name-duplicate', params: { name: 'Push' } },
      { code: 'session-empty', params: { name: '' } },
      { code: 'slot-exercise-missing', params: { name: 'Push' } },
      { code: 'sets-out-of-range', params: { name: 'Push' } },
      { code: 'rotation-empty', params: {} },
      { code: 'rotation-unknown-session', params: {} },
    ];
    const text = issues.map(strings.issue);
    expect(new Set(text).size).toBe(issues.length);
    expect(text[1]).toContain('A|B');
    expect(text[3]).toBe('A session has no exercises yet');
  });
});
