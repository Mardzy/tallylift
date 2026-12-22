import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '../../../lib/agent/client';
import { actionLabel, noticeText } from './noticeText';

describe('noticeText', () => {
  it('has words for every error code', () => {
    for (const code of ERROR_CODES) expect(noticeText({ key: 'k', kind: 'error', code }).length).toBeGreaterThan(10);
  });
  it('says when to retry for a rate limit, and only when the API said', () => {
    expect(noticeText({ key: 'k', kind: 'error', code: 'rate_limited', retryAfter: 20 })).toContain('in 20 seconds');
    expect(noticeText({ key: 'k', kind: 'error', code: 'rate_limited', retryAfter: 1 })).toContain('in 1 second.');
    expect(noticeText({ key: 'k', kind: 'error', code: 'rate_limited' })).toContain('in a moment');
  });
  it('names the guard refusals and the step limit', () => {
    expect(noticeText({ key: 'k', kind: 'failed', tool: 't', code: 'stale' })).toContain('another device');
    expect(noticeText({ key: 'k', kind: 'failed', tool: 't', code: 'not_found' })).toContain(
      'that change was not written',
    );
    expect(noticeText({ key: 'k', kind: 'stepLimit' })).toContain('too many steps');
  });
  it('says nothing was undone for a failed Undo', () => {
    expect(noticeText({ key: 'k', kind: 'failed', tool: 'undo', code: 'stale' })).toContain('nothing was undone');
  });
  it('labels each action', () => {
    expect(actionLabel('fixKey')).toBe('Fix the key');
    expect(actionLabel('retry')).toBe('Try again');
  });
});
