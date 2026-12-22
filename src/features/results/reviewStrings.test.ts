import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('review chips', () => {
  it('say 1 session and 1 exercise in the singular', () => {
    expect(strings.sessionsChip({ count: 1 })).toBe('1 session');
    expect(strings.exercisesChip({ count: 1 })).toBe('1 exercise');
    expect(strings.sessionsChip({ count: 0 })).toBe('0 sessions');
    expect(strings.exercisesChip({ count: 2 })).toBe('2 exercises');
  });
});
