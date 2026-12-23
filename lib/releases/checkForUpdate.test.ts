import { describe, expect, it, vi } from 'vitest';
import { checkForUpdate, decideUpdate, newestRelease, RELEASES_URL, UpdateCheckError } from './checkForUpdate';
import { releasesBody } from './fixtures';

const reply = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('newestRelease', () => {
  it('skips drafts and takes the first release in the list', () => {
    const body = releasesBody([{ tag: 'v0.3.0', draft: true }, { tag: 'v0.2.0', prerelease: true }, { tag: 'v0.1.0' }]);
    expect(newestRelease(body)).toEqual({
      version: '0.2.0',
      url: 'https://github.com/Mardzy/tallylift/releases/tag/v0.2.0',
    });
  });
  it('skips tags that are not versions', () => {
    expect(newestRelease(releasesBody([{ tag: 'nightly' }, { tag: 'v0.1.0' }]))?.version).toBe('0.1.0');
  });
  it('is null for no releases or the wrong shape', () => {
    expect(newestRelease([])).toBeNull();
    expect(newestRelease({ message: 'Not Found' })).toBeNull();
    expect(newestRelease([{ tag_name: 1 }])).toBeNull();
  });
  it('never links outside this repository', () => {
    const body = [{ tag_name: 'v9.0.0', html_url: 'https://evil.example/x', draft: false }];
    expect(newestRelease(body)?.url).toBe('https://github.com/Mardzy/tallylift/releases/');
  });
});

describe('decideUpdate', () => {
  it('is available when a newer release exists', () => {
    expect(decideUpdate('0.1.0', releasesBody([{ tag: 'v0.1.1' }]))).toEqual({
      status: 'available',
      version: '0.1.1',
      url: 'https://github.com/Mardzy/tallylift/releases/tag/v0.1.1',
    });
  });
  it('is current on the same version, an older one or no releases', () => {
    expect(decideUpdate('0.1.0', releasesBody([{ tag: 'v0.1.0' }]))).toEqual({ status: 'current', version: '0.1.0' });
    expect(decideUpdate('0.2.0', releasesBody([{ tag: 'v0.1.0' }])).status).toBe('current');
    expect(decideUpdate('0.1.0', []).status).toBe('current');
  });
  it('offers a pre-release tag only to a build that is itself one', () => {
    const body = releasesBody([{ tag: 'v0.2.0-rc.1', prerelease: true }]);
    expect(decideUpdate('0.1.0', body).status).toBe('current');
    expect(decideUpdate('0.2.0-beta.1', body).status).toBe('available');
  });
  it('picks the highest version, not the first in the list', () => {
    const body = releasesBody([{ tag: 'v0.1.1' }, { tag: 'v0.2.0' }, { tag: 'v0.1.0' }]);
    expect(decideUpdate('0.1.0', body)).toMatchObject({ status: 'available', version: '0.2.0' });
  });
});

describe('checkForUpdate', () => {
  it('asks for the five newest releases and sends no credentials', async () => {
    const fetchFn = reply(200, releasesBody([{ tag: 'v0.1.1' }]));
    expect(await checkForUpdate('0.1.0', fetchFn)).toMatchObject({ status: 'available', version: '0.1.1' });
    const [url, init] = vi.mocked(fetchFn).mock.calls[0]!;
    expect(url).toBe(RELEASES_URL);
    expect(init?.credentials).toBe('omit');
    expect(JSON.stringify(init?.headers)).not.toMatch(/authorization/i);
  });
  it('says offline when the request cannot be made', async () => {
    const fetchFn = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    await expect(checkForUpdate('0.1.0', fetchFn)).rejects.toMatchObject({ code: 'offline' });
  });
  it('says rate-limited on 403 and 429', async () => {
    await expect(checkForUpdate('0.1.0', reply(403, {}))).rejects.toMatchObject({ code: 'rate-limited' });
    await expect(checkForUpdate('0.1.0', reply(429, {}))).rejects.toMatchObject({ code: 'rate-limited' });
  });
  it('says failed on other statuses and unreadable bodies', async () => {
    await expect(checkForUpdate('0.1.0', reply(500, {}))).rejects.toBeInstanceOf(UpdateCheckError);
    await expect(checkForUpdate('0.1.0', reply(200, { message: 'x' }))).rejects.toMatchObject({ code: 'failed' });
    const bad = vi.fn(async () => new Response('<html>', { status: 200 })) as unknown as typeof fetch;
    await expect(checkForUpdate('0.1.0', bad)).rejects.toMatchObject({ code: 'failed' });
  });
});
