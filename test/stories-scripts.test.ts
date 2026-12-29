import { failureOf } from '../scripts/check-stories';
import { request } from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OUT,
  parseArgs,
  runStory,
  serveStatic,
  type StoryPage,
  resolveStaticPath,
  selectStories,
  shotName,
  storiesIn,
  type IndexEntry,
} from '../scripts/run-story.ts';

const story = (id: string, type = 'story'): IndexEntry => ({ id, type, title: 't', name: 'n' });
const STORIES = [
  story('ui-button--primary'),
  story('ui-button--ghost'),
  story('ui-buttonbar--one'),
  story('features-train-menu--open'),
];

describe('parseArgs', () => {
  it('takes a target and defaults the folder', () => {
    expect(parseArgs(['ui-button--primary'], 'usage')).toEqual({ target: 'ui-button--primary', out: DEFAULT_OUT });
  });
  it('takes --out before or after the target', () => {
    expect(parseArgs(['--out', 'x', 'a'], 'u')).toEqual({ target: 'a', out: 'x' });
    expect(parseArgs(['a', '--out', 'x'], 'u')).toEqual({ target: 'a', out: 'x' });
  });
  it('throws the usage text for a missing target, a missing folder or an unknown flag', () => {
    expect(() => parseArgs([], 'USAGE')).toThrow('USAGE');
    expect(() => parseArgs(['a', '--out'], 'USAGE')).toThrow('USAGE');
    expect(() => parseArgs(['a', '--bogus'], 'USAGE')).toThrow('USAGE');
    expect(() => parseArgs(['a', 'b'], 'USAGE')).toThrow('USAGE');
  });
});

describe('selectStories', () => {
  it('prefers an exact id', () => {
    expect(selectStories(STORIES, 'ui-button--ghost').map(s => s.id)).toEqual(['ui-button--ghost']);
  });
  it('takes an area as an id prefix, not a name prefix', () => {
    expect(selectStories(STORIES, 'ui-button').map(s => s.id)).toEqual(['ui-button--primary', 'ui-button--ghost']);
    expect(selectStories(STORIES, 'ui').map(s => s.id)).toHaveLength(3);
  });
  it('is empty when nothing matches', () => {
    expect(selectStories(STORIES, 'nope')).toEqual([]);
  });
});

describe('storiesIn', () => {
  it('drops docs entries and tolerates a missing list', () => {
    const entries = { a: story('a'), b: story('b', 'docs') };
    expect(storiesIn({ entries }).map(s => s.id)).toEqual(['a']);
    expect(storiesIn({})).toEqual([]);
  });
});

describe('shotName', () => {
  it('makes a safe png name', () => {
    expect(shotName('ui-button--primary')).toBe('ui-button--primary.png');
    expect(shotName('a/b c')).toBe('a_b_c.png');
  });
});

describe('resolveStaticPath', () => {
  it('maps URLs inside the root and refuses escapes', () => {
    expect(resolveStaticPath('root', '/iframe.html?id=x')).toBe('root/iframe.html');
    expect(resolveStaticPath('root', '/')).toBe('root/index.html');
    expect(resolveStaticPath('root', '/../secret')).toBe('root/secret');
    expect(resolveStaticPath('root', '/%2e%2e/%2e%2e/etc/passwd')).toBe('root/etc/passwd');
  });
});

type Outcome = { passed: boolean; reason?: string };

/** A page whose story ends as `outcome`, or never ends when `outcome` is undefined (the wait rejects). */
function stubPage(outcome: Outcome | undefined, consoleErrors: string[] = []) {
  const shots: string[] = [];
  const listeners: Record<string, (arg: never) => void> = {};
  const page = {
    on: (event: string, fn: (arg: never) => void) => {
      listeners[event] = fn;
      if (event === 'console')
        for (const text of consoleErrors) (fn as (m: unknown) => void)({ type: () => 'error', text: () => text });
    },
    off: () => undefined,
    addInitScript: async () => undefined,
    goto: async () => null,
    waitForFunction: async () => {
      if (!outcome) throw new Error('Timeout');
      return undefined;
    },
    evaluate: async () => outcome,
    screenshot: async (options: { path: string }) => {
      shots.push(options.path);
      return Buffer.from('');
    },
  };
  return { page: page as unknown as StoryPage, shots };
}

describe('runStory', () => {
  it('passes when the story finishes, and screenshots it', async () => {
    const { page, shots } = stubPage({ passed: true });
    expect(await runStory(page, 'http://x', 'a--b', 'out/a.png')).toEqual({ id: 'a--b', passed: true, errors: [] });
    expect(shots).toEqual(['out/a.png']);
  });
  it('fails with the reason when play throws, keeping the console errors', async () => {
    const { page, shots } = stubPage({ passed: false, reason: 'play function threw: nope' }, ['boom']);
    const result = await runStory(page, 'http://x', 'a--b', 'out/a.png');
    expect(result).toMatchObject({ passed: false, reason: 'play function threw: nope', errors: ['boom'] });
    expect(shots).toHaveLength(1);
  });
  it('fails with a timeout reason when the story never finishes, and still screenshots', async () => {
    const { page, shots } = stubPage(undefined);
    const result = await runStory(page, 'http://x', 'a--b', 'out/a.png');
    expect(result.passed).toBe(false);
    expect(result.reason).toMatch(/no result after 30s/);
    expect(shots).toHaveLength(1);
  });
});

describe('serveStatic', () => {
  function get(origin: string, path: string): Promise<number> {
    return new Promise((resolve, reject) => {
      request(origin + path, res => {
        res.resume();
        resolve(res.statusCode ?? 0);
      })
        .on('error', reject)
        .end();
    });
  }
  it('answers 400 to a malformed escape, 404 to a missing file, 200 to a file, without crashing', async () => {
    const { server, origin } = await serveStatic('scripts');
    try {
      expect(await get(origin, '/%E0%A4%A')).toBe(400);
      expect(await get(origin, '/nope.txt')).toBe(404);
      expect(await get(origin, '/run-story.ts')).toBe(200);
      expect(await get(origin, '/run-story.ts')).toBe(200);
    } finally {
      server.close();
    }
  });
});

describe('failureOf', () => {
  const result = { id: 'a--b', passed: true, errors: [] as string[] };

  it('passes a story that rendered with nothing logged', () => {
    expect(failureOf(result)).toBeUndefined();
  });

  it('fails a story that logged an error, such as a screen the crash boundary caught', () => {
    expect(failureOf({ ...result, errors: ['Error: boom\n  at x'] })).toBe('Error: boom');
  });

  it('gives the reason of a story that did not pass', () => {
    expect(failureOf({ ...result, passed: false, reason: 'story threw: no', errors: ['other'] })).toBe(
      'story threw: no',
    );
  });
});
