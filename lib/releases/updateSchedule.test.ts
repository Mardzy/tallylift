import { describe, expect, it } from 'vitest';
import { CHECK_EVERY_MS, checkDue } from './updateSchedule';

const now = new Date('2026-12-23T12:00:00Z');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe('checkDue', () => {
  it('is due before the first check', () => expect(checkDue(null, now)).toBe(true));
  it('is not due inside 24 hours', () => expect(checkDue(ago(CHECK_EVERY_MS - 1), now)).toBe(false));
  it('is due at 24 hours', () => expect(checkDue(ago(CHECK_EVERY_MS), now)).toBe(true));
  it('is due when the saved time is unreadable or in the future', () => {
    expect(checkDue('not a date', now)).toBe(true);
    expect(checkDue(ago(-1000), now)).toBe(true);
  });
});
