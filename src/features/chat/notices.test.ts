import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '../../../lib/agent/client';
import { candidatesOf } from './items';
import { noticeFor } from './notices';

describe('noticeFor', () => {
  it('has a notice for every error code of the client', () => {
    for (const code of ERROR_CODES) expect(noticeFor({ key: 'k', kind: 'error', code })).not.toBeNull();
  });

  it('gives each code the way forward the spec names', () => {
    const action = (code: (typeof ERROR_CODES)[number]) => noticeFor({ key: 'k', kind: 'error', code })?.action;
    expect(action('bad_key')).toBe('fixKey');
    expect(action('no_key')).toBe('setup');
    expect(action('too_long')).toBe('newConversation');
    expect(action('refused')).toBeNull();
    expect(['no_credit', 'offline', 'rate_limited', 'overloaded', 'unknown'].map(c => action(c as never))).toEqual(
      Array(5).fill('retry'),
    );
  });

  it('gives a failed Undo no Try again, which would resend the message that was undone', () => {
    const undo = noticeFor({ key: 'k', kind: 'failed', tool: 'undo', code: 'stale' });
    expect(undo).toEqual({ intent: 'warning', action: null });
  });

  it('shows the guard refusals not_found and stale, and the step limit, and nothing for other failures', () => {
    expect(noticeFor({ key: 'k', kind: 'failed', tool: 'log_sets', code: 'not_found' })?.intent).toBe('error');
    expect(noticeFor({ key: 'k', kind: 'failed', tool: 'log_sets', code: 'stale' })?.action).toBe('retry');
    expect(noticeFor({ key: 'k', kind: 'failed', tool: 'log_sets', code: 'invalid_input' })).toBeNull();
    expect(noticeFor({ key: 'k', kind: 'failed', tool: 'get_split', code: 'not_found', read: true })).toBeNull();
    expect(noticeFor({ key: 'k', kind: 'stepLimit' })?.intent).toBe('info');
    expect(noticeFor({ key: 'k', kind: 'user', text: 'hi' })).toBeNull();
  });
});

describe('candidatesOf', () => {
  it('reads the names a command offered', () => {
    expect(candidatesOf({ candidates: ['Incline Press', 'Bench Press'] })).toEqual(['Incline Press', 'Bench Press']);
  });
  it('is undefined for no detail, no list or an empty one', () => {
    expect(candidatesOf(undefined)).toBeUndefined();
    expect(candidatesOf({ path: 'x' })).toBeUndefined();
    expect(candidatesOf({ candidates: [] })).toBeUndefined();
  });
});
