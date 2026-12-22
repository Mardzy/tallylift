// Runs one story's `play` function against the built Storybook and says whether it passed (#278).
//
//   pnpm stories:run <story-id> [--out <dir>]
//
// Prints PASS or FAIL, the console errors the story raised, and the path of a screenshot. Exits 1 on FAIL. Serves
// `storybook-static/` itself (building it first if it is missing) and drives it with Playwright's Chromium, so there
// is no Storybook dev server to start. A story with no `play` function passes as soon as it renders. Story ids are in
// `storybook-static/index.json`. The helpers below are shared with `story-shots.ts` and unit-tested in
// `test/stories-scripts.test.ts`.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Page } from '@playwright/test';

export const STATIC_DIR = 'storybook-static';
export const DEFAULT_OUT = 'test-results/stories';
/** How long a story gets to render and finish its `play` function. */
export const STORY_TIMEOUT_MS = 30_000;

export type IndexEntry = { id: string; type: string; title: string; name: string };
export type Args = { target: string; out: string };

/** `<target> [--out <dir>]`; throws a usage message when the target is missing or a flag is unknown. */
export function parseArgs(argv: string[], usage: string): Args {
  let target = '';
  let out = DEFAULT_OUT;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--out') {
      const value = argv[++i];
      if (!value) throw new Error(`--out needs a folder. ${usage}`);
      out = value;
    } else if (arg.startsWith('--') || target) {
      throw new Error(`Unexpected "${arg}". ${usage}`);
    } else {
      target = arg;
    }
  }
  if (!target) throw new Error(usage);
  return { target, out };
}

/** The stories (not docs pages) in a Storybook `index.json`, in index order. */
export function storiesIn(index: { entries?: Record<string, IndexEntry> }): IndexEntry[] {
  return Object.values(index.entries ?? {}).filter(entry => entry.type === 'story');
}

/**
 * The stories a target names: the story with that exact id, else every story whose id is the target or starts with
 * `<target>-` (an area such as `ui-button`, or a title such as `features-train`). Empty when nothing matches.
 */
export function selectStories(stories: IndexEntry[], target: string): IndexEntry[] {
  const exact = stories.filter(story => story.id === target);
  if (exact.length > 0) return exact;
  return stories.filter(story => story.id.startsWith(`${target}-`));
}

/** A safe file name for a story id. */
export function shotName(id: string): string {
  return `${id.replace(/[^a-zA-Z0-9._-]/g, '_')}.png`;
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

/** The file a URL path names under `root`, or undefined if it would leave `root`. */
export function resolveStaticPath(root: string, urlPath: string): string | undefined {
  const clean = normalize(decodeURIComponent(urlPath.split('?')[0]!)).replace(/^[/\\]+/, '');
  const file = join(root, clean === '' ? 'index.html' : clean);
  return file === root || file.startsWith(root + sep) ? file : undefined;
}

/** Builds `storybook-static/` when its index is missing. */
export function ensureBuilt(): void {
  if (existsSync(join(STATIC_DIR, 'index.json'))) return;
  console.log(`${STATIC_DIR}/ not found: running pnpm build-storybook`);
  const result = spawnSync('pnpm', ['build-storybook'], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('pnpm build-storybook failed');
}

/** Serves `storybook-static/` on a free port; resolves with the server and its origin. */
export function serveStatic(root = STATIC_DIR): Promise<{ server: Server; origin: string }> {
  const server = createServer((req, res) => {
    let file: string | undefined;
    try {
      file = resolveStaticPath(root, req.url ?? '/');
    } catch {
      // decodeURIComponent throws on a malformed % escape.
      res.writeHead(400).end('Bad request');
      return;
    }
    if (!file || !existsSync(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

export function loadStories(): IndexEntry[] {
  return storiesIn(JSON.parse(readFileSync(join(STATIC_DIR, 'index.json'), 'utf8')));
}

export function storyUrl(origin: string, id: string): string {
  return `${origin}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`;
}

/** The part of Playwright's `Page` that `runStory` uses, so tests can pass a stub. */
export type StoryPage = Pick<
  Page,
  'on' | 'off' | 'addInitScript' | 'goto' | 'waitForFunction' | 'evaluate' | 'screenshot'
>;

export type StoryResult = { id: string; passed: boolean; reason?: string | undefined; errors: string[] };

// Storybook's preview announces how a story ended on its channel: `storyRendered` once `play` has finished, or one of
// the failure events below. The script records the first of them on `window`.
const WATCH_CHANNEL = `
  window.__storyOutcome = null;
  const timer = setInterval(() => {
    const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
    if (!channel) return;
    clearInterval(timer);
    const fail = (reason) => (error) => {
      window.__storyOutcome ??= { passed: false, reason: reason + ': ' + (error?.message ?? error?.title ?? JSON.stringify(error)) };
    };
    channel.on('storyRendered', () => { window.__storyOutcome ??= { passed: true }; });
    channel.on('playFunctionThrewException', fail('play function threw'));
    channel.on('storyThrewException', fail('story threw'));
    channel.on('storyErrored', fail('story errored'));
    channel.on('storyMissing', fail('story missing'));
  }, 5);
`;

/** Renders one story on `page`, waits for its outcome, screenshots it into `shot`, and collects console errors. */
export async function runStory(page: StoryPage, origin: string, id: string, shot: string): Promise<StoryResult> {
  const errors: string[] = [];
  const onConsole = (message: { type(): string; text(): string }) => {
    if (message.type() === 'error') errors.push(message.text());
  };
  const onPageError = (error: Error) => errors.push(error.message);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  try {
    await page.addInitScript(WATCH_CHANNEL);
    await page.goto(storyUrl(origin, id));
    let outcome: { passed: boolean; reason?: string };
    try {
      await page.waitForFunction('window.__storyOutcome !== null', undefined, { timeout: STORY_TIMEOUT_MS });
      outcome = (await page.evaluate('window.__storyOutcome')) as { passed: boolean; reason?: string };
    } catch {
      outcome = { passed: false, reason: `no result after ${STORY_TIMEOUT_MS / 1000}s` };
    }
    await page.screenshot({ path: shot });
    return { id, passed: outcome.passed, reason: outcome.reason, errors };
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
  }
}

const USAGE = 'Usage: pnpm stories:run <story-id> [--out <folder>]';

async function main(): Promise<void> {
  const { target, out } = parseArgs(process.argv.slice(2), USAGE);
  ensureBuilt();
  const stories = loadStories();
  const story = stories.find(entry => entry.id === target);
  if (!story) {
    const near = selectStories(stories, target)
      .slice(0, 10)
      .map(entry => `  ${entry.id}`);
    throw new Error(`No story with id "${target}".${near.length > 0 ? `\nDid you mean:\n${near.join('\n')}` : ''}`);
  }
  mkdirSync(out, { recursive: true });
  const { server, origin } = await serveStatic();
  const browser = await chromium.launch();
  try {
    const shot = join(out, shotName(story.id));
    const result = await runStory(await browser.newPage(), origin, story.id, shot);
    console.log(`${result.passed ? 'PASS' : 'FAIL'} ${story.id} (${story.title} / ${story.name})`);
    if (result.reason) console.log(`  ${result.reason}`);
    console.log(result.errors.length === 0 ? 'Console errors: none' : `Console errors (${result.errors.length}):`);
    for (const error of result.errors) console.log(`  ${error}`);
    console.log(`Screenshot: ${shot}`);
    process.exitCode = result.passed ? 0 : 1;
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
