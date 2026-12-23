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

describe('buildDiagnostics limits', () => {
  it('redacts before cutting, so a secret at the cut is never left half shown', () => {
    const token = `ghp_${'a'.repeat(40)}`;
    const error = new Error('x');
    error.stack = `${'z'.repeat(19_990)} ${token}`;
    const text = buildDiagnostics({ ...base, error });
    expect(text).not.toContain('ghp_');
    expect(text).not.toContain('aaaa');
  });

  it('hides an unterminated quote right at the cut', () => {
    const error = new Error('x');
    error.stack = `${'z'.repeat(19_990)} password="hunter2 and more`;
    const text = buildDiagnostics({ ...base, error });
    expect(text).not.toContain('hunter2');
  });

  it.each(['a', 'password', 'a-', '"', 'password="', "token='", '://a:'])('redacts 200 KB of %s quickly', unit => {
    const big = unit.repeat(Math.ceil(200_000 / unit.length));
    const started = performance.now();
    redactSecrets(big);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it.each(['a', 'password', 'a-', '"'])('finishes quickly on 200 KB of %s', unit => {
    const big = unit.repeat(Math.ceil(200_000 / unit.length));
    const error = new Error(big);
    error.stack = big;
    const started = performance.now();
    const text = buildDiagnostics({ ...base, error });
    expect(performance.now() - started).toBeLessThan(1000);
    expect(text).toContain('[truncated]');
    expect(text.length).toBeLessThan(50_000);
  });

  it('shows a placeholder, never the raw value, when the stack is not a string', () => {
    const error = new Error('boom');
    (error as unknown as { stack: unknown }).stack = 5;
    const text = buildDiagnostics({ ...base, error });
    expect(text).toContain('[could not be shown safely]');
    expect(text).toContain('Error: Error: boom');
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
    ['{"token":"abc123","ok":true}', '{"token":"[removed]","ok":true}'],
    ["{ 'access_token' : 'abc 123' }", '{ \'access_token\' : "[removed]" }'],
    ['x-api-key: abc123 sent', 'x-api-key: [removed] sent'],
    ['client_secret=abc123', 'client_secret=[removed]'],
    ['refresh_token=abc123&id_token=def456', 'refresh_token=[removed]&id_token=[removed]'],
    ['Authorization: Bearer abc', 'Authorization: [removed]'],
    ['Authorization: Basic YWI=', 'Authorization: [removed]'],
    ['sent Bearer abc123', 'sent [removed]'],
    ['https://user:p@ss@host.com/a', 'https://[removed]@host.com/a'],
    ['{"password":"a\\"bsecret"}', '{"password":"[removed]"}'],
    ["'token': 'it\\'s secret' ok", '\'token\': "[removed]" ok'],
    ['password = "my pass word" rest', 'password = "[removed]" rest'],
    ['secret="a b"; rest', 'secret="[removed]"; rest'],
    ["key='a b' z", 'key="[removed]" z'],
    ['Authorization: Digest username="u", response="RESP123"', 'Authorization: [removed]'],
    ['password="abc def', 'password="[removed]"'],
    ['{"token": "abc def\nnext line', '{"token": "[removed]"\nnext line'],
    ['cookie=abc123; path=/', 'cookie=[removed]; path=/'],
    ['-----BEGIN RSA PRIVATE KEY-----\nMIIB abc\ndef\n-----END RSA PRIVATE KEY----- after', '[removed] after'],
    ['-----BEGIN PRIVATE KEY-----\nMIIB cut off', '[removed]'],
    ['at Object.key (file.ts:1:1) on line 3', 'at Object.key (file.ts:1:1) on line 3'],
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
