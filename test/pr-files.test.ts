import { describe, expect, it } from 'vitest';
import { everLabelled, everLabelledAny, githubRequest, listPrFiles, run, type Request } from '../scripts/pr-files.ts';

/** A fake API: `pages[path]` lists each page's body, by page number from 1. Missing pages are empty lists. */
function fakeApi(pages: Record<string, unknown[][]>, status = 200) {
  const calls: string[] = [];
  const request: Request = path => {
    calls.push(path);
    const url = new URL(path, 'https://api.example/');
    const n = Number(url.searchParams.get('page'));
    const body = pages[url.pathname.slice(1)]?.[n - 1] ?? [];
    return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });
  };
  return { request, calls };
}

const FILES = 'repos/o/r/pulls/7/files';
const EVENTS = 'repos/o/r/issues/7/events';
const files = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ filename: `f${from + i}.ts` }));
const labelled = (name: string) => ({ event: 'labeled', label: { name } });
const unlabelled = (name: string) => ({ event: 'unlabeled', label: { name } });
const other = (count: number) => Array.from({ length: count }, () => ({ event: 'commented' }));

describe('listPrFiles', () => {
  it('reads one page', async () => {
    const api = fakeApi({ [FILES]: [[{ filename: 'a.ts' }, { filename: 'b.ts' }]] });
    expect(await listPrFiles('o/r', 7, api.request)).toEqual(['a.ts', 'b.ts']);
    expect(api.calls).toEqual([`${FILES}?per_page=100&page=1`]);
  });

  it('pages until a short page', async () => {
    const api = fakeApi({ [FILES]: [files(0, 100), files(100, 100), files(200, 5)] });
    const result = await listPrFiles('o/r', 7, api.request);
    expect(result).toHaveLength(205);
    expect(result.at(-1)).toBe('f204.ts');
    expect(api.calls).toHaveLength(3);
  });

  it('stops on an empty page after full ones', async () => {
    const api = fakeApi({ [FILES]: [files(0, 100)] });
    expect(await listPrFiles('o/r', 7, api.request)).toHaveLength(100);
    expect(api.calls).toHaveLength(2);
  });

  it('fails at exactly 3,000 files instead of returning a partial list', async () => {
    const pages = Array.from({ length: 30 }, (_, i) => files(i * 100, 100));
    const api = fakeApi({ [FILES]: pages });
    await expect(listPrFiles('o/r', 7, api.request)).rejects.toThrow(/3000 or more files/);
    expect(api.calls).toHaveLength(30);
  });

  it('lists both paths of a rename', async () => {
    const api = fakeApi({ [FILES]: [[{ filename: 'new.ts', previous_filename: 'old.ts' }, { filename: 'c.ts' }]] });
    expect(await listPrFiles('o/r', 7, api.request)).toEqual(['new.ts', 'old.ts', 'c.ts']);
  });

  it('throws on an API error', async () => {
    const api = fakeApi({}, 502);
    await expect(listPrFiles('o/r', 7, api.request)).rejects.toThrow('GitHub API 502');
  });

  it('throws when the body is not a list', async () => {
    const request: Request = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
    await expect(listPrFiles('o/r', 7, request)).rejects.toThrow(/no list/);
  });
});

describe('everLabelledAny', () => {
  it('is true when any of the names was labelled, so a renamed label still counts', async () => {
    const api = fakeApi({ [EVENTS]: [[labelled('automation/agent-pr')]] });
    expect(await everLabelledAny('o/r', 7, ['agent', 'automation/agent-pr'], api.request)).toBe(true);
  });

  it('is false when none of the names was labelled', async () => {
    const api = fakeApi({ [EVENTS]: [[labelled('hold')]] });
    expect(await everLabelledAny('o/r', 7, ['agent', 'automation/agent-pr'], api.request)).toBe(false);
  });
});

describe('everLabelled', () => {
  it('finds the label on page 2', async () => {
    const api = fakeApi({ [EVENTS]: [other(100), [labelled('agent')]] });
    expect(await everLabelled('o/r', 7, 'agent', api.request)).toBe(true);
    expect(api.calls).toEqual([`${EVENTS}?per_page=100&page=1`, `${EVENTS}?per_page=100&page=2`]);
  });

  it('is false when the label was never added', async () => {
    const api = fakeApi({ [EVENTS]: [[labelled('hold'), ...other(3)]] });
    expect(await everLabelled('o/r', 7, 'agent', api.request)).toBe(false);
  });

  it('stays true after the label is removed', async () => {
    const api = fakeApi({ [EVENTS]: [[labelled('agent'), unlabelled('agent')]] });
    expect(await everLabelled('o/r', 7, 'agent', api.request)).toBe(true);
  });

  it('ignores an unlabeled event alone', async () => {
    const api = fakeApi({ [EVENTS]: [[unlabelled('agent')]] });
    expect(await everLabelled('o/r', 7, 'agent', api.request)).toBe(false);
  });

  it('reads at most 10 pages', async () => {
    const api = fakeApi({ [EVENTS]: Array.from({ length: 12 }, () => other(100)) });
    expect(await everLabelled('o/r', 7, 'agent', api.request)).toBe(false);
    expect(api.calls).toHaveLength(10);
  });

  it('throws on an API error, never answers no', async () => {
    const api = fakeApi({}, 403);
    await expect(everLabelled('o/r', 7, 'agent', api.request)).rejects.toThrow('GitHub API 403');
  });
});

describe('CLI', () => {
  const env = { GITHUB_REPOSITORY: 'o/r', PR: '7' };
  const api = fakeApi({
    [FILES]: [[{ filename: 'a.ts' }, { filename: 'b.ts' }]],
    [EVENTS]: [[labelled('agent')]],
  });

  it('prints files one per line, and true or false for a label', async () => {
    expect(await run(['files'], env, api.request)).toBe('a.ts\nb.ts');
    expect(await run(['ever-labelled', 'agent'], env, api.request)).toBe('true');
    expect(await run(['ever-labelled', 'hold'], env, api.request)).toBe('false');
  });

  it('rejects a bad environment or command', async () => {
    await expect(run(['files'], { PR: '7' }, api.request)).rejects.toThrow('GITHUB_REPOSITORY');
    await expect(run(['files'], { GITHUB_REPOSITORY: 'o/r', PR: 'x' }, api.request)).rejects.toThrow('PR must');
    await expect(run(['ever-labelled'], env, api.request)).rejects.toThrow('usage');
    await expect(run(['nope'], env, api.request)).rejects.toThrow('usage');
  });

  it('sends the token to api.github.com', async () => {
    const seen: { url: string; auth: string }[] = [];
    const fake = ((url: string, init: { headers: Record<string, string> }) => {
      seen.push({ url, auth: init.headers.Authorization ?? '' });
      return Promise.resolve(new Response('[]'));
    }) as unknown as typeof fetch;
    await githubRequest('t0k', fake)('repos/o/r/pulls/7/files?page=1');
    expect(seen).toEqual([{ url: 'https://api.github.com/repos/o/r/pulls/7/files?page=1', auth: 'Bearer t0k' }]);
  });
});
