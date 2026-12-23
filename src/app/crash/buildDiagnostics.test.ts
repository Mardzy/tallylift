import { describe, expect, it } from 'vitest';
import { buildDiagnostics, redactSecrets } from './buildDiagnostics';

const base = { version: '0.1.0', platform: 'web, Linux', route: '#/library' };

describe('buildDiagnostics', () => {
  it('holds version, platform, route, message and stack', () => {
    const error = new Error('boom');
    error.stack = 'Error: boom\n    at Library (library.tsx:1:1)';
    const text = buildDiagnostics({ ...base, error });
    expect(text).toContain('App version: 0.1.0');
    expect(text).toContain('Platform: web, Linux');
    expect(text).toContain('Route: #/library');
    expect(text).toContain('Error: Error: boom');
    expect(text).toContain('at Library (library.tsx:1:1)');
  });

  it('says so when there is no stack', () => {
    const error = new Error('x');
    delete error.stack;
    expect(buildDiagnostics({ ...base, error })).toContain('(no stack)');
  });

  it('ignores anything but its four fields, such as a token held in state', () => {
    const token = 'ghp_abcdefghijklmnopqrstuvwxyz0123456789';
    const input = { ...base, error: new Error('boom'), state: { token }, files: { 'log.md': 'secret' } };
    const text = buildDiagnostics(input);
    expect(text).not.toContain(token);
    expect(text).not.toContain('secret');
  });

  it('removes a token that is inside the error text', () => {
    const token = 'github_pat_11ABCDEFG0abcdefghijklmnopqrstuvwxyz';
    const error = new Error(`request failed for ${token}`);
    error.stack = `Error: ${token}\n    at sync.ts:1:1`;
    const text = buildDiagnostics({ ...base, error });
    expect(text).not.toContain(token);
    expect(text).toContain('[removed]');
  });
});

describe('redactSecrets', () => {
  it.each([
    ['https://api.example.com/x?token=abc123def456', 'https://api.example.com/x?token=[removed]'],
    ['access_token=abc123 failed', 'access_token=[removed] failed'],
    ['?api-key=abc123&x=1', '?api-key=[removed]&x=1'],
    ['password=hunter2', 'password=[removed]'],
    ['https://user:s3cret@github.com/a/b.git', 'https://[removed]@github.com/a/b.git'],
    ['Authorization: Basic dXNlcjpwYXNzd29yZDEyMzQ1', 'Authorization: [removed]'],
  ])('hides the secret in %s', (input, expected) => {
    expect(redactSecrets(input)).toBe(expected);
  });

  it('hides a secret in the route too', () => {
    const text = buildDiagnostics({ ...base, route: '#/sync?token=abc123', error: new Error('x') });
    expect(text).toContain('Route: #/sync?token=[removed]');
  });

  it.each([
    'ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    'sk-ant-abcdefghijklmnopqrstuv',
    'Bearer abcdefghijklmnopqrstuvwxyz',
  ])('hides %s', secret => {
    expect(redactSecrets(`value ${secret} end`)).toBe('value [removed] end');
  });

  it('leaves ordinary text alone', () => {
    expect(redactSecrets('Cannot read properties of undefined')).toBe('Cannot read properties of undefined');
  });
});
