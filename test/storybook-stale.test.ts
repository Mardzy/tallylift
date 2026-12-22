import { describe, expect, it } from 'vitest';
import { needsBuild, publishedSha } from '../scripts/storybook-stale';

const reply = (ok: boolean, body: unknown) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

describe('needsBuild', () => {
  it('skips a scheduled run when the site is already at main', () =>
    expect(needsBuild('abc', 'abc', false)).toBe(false));
  it('builds when main moved on', () => expect(needsBuild('abc', 'def', false)).toBe(true));
  it('builds when nothing is published yet', () => expect(needsBuild(undefined, 'abc', false)).toBe(true));
  it('always builds on a manual run', () => expect(needsBuild('abc', 'abc', true)).toBe(true));
});

describe('publishedSha', () => {
  it('reads the sha from version.json', async () =>
    expect(await publishedSha('https://x.test/app/', reply(true, { sha: 'abc' }))).toBe('abc'));
  it('is undefined for a 404', async () =>
    expect(await publishedSha('https://x.test/app/', reply(false, {}))).toBeUndefined());
  it('is undefined for a body without a sha', async () =>
    expect(await publishedSha('https://x.test/app/', reply(true, { sha: 3 }))).toBeUndefined());
  it('is undefined when the request throws', async () =>
    expect(
      await publishedSha('https://x.test/app/', (async () => {
        throw new Error('offline');
      }) as unknown as typeof fetch),
    ).toBeUndefined());
});
