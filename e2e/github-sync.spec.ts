import { createHash } from 'node:crypto';
import { expect, test, type Page, type Route } from '@playwright/test';
import { DISCLAIMER_VERSION } from '../src/shared/storage/disclaimerAck';
import { pickExercise, startSample } from './helpers';

// GitHub sync end to end, against a fake GitHub API served by page.route (no network, no token).

const sha = (text: string) =>
  createHash('sha1')
    .update(`blob ${Buffer.byteLength(text)}\0${text}`)
    .digest('hex');

/** Just enough of the GitHub REST API: one repo, one branch, git data endpoints. */
function fakeGitHub(files: Record<string, string>) {
  const blobs = new Map<string, string>();
  const trees = new Map<string, Map<string, string>>();
  const commits = new Map<string, { tree: string; message: string }>();
  let n = 0;
  const makeTree = (entries: Map<string, string>) => {
    const id = `tree${++n}`;
    trees.set(id, entries);
    return id;
  };
  const put = (text: string) => (blobs.set(sha(text), text), sha(text));
  const first = makeTree(new Map(Object.entries(files).map(([p, t]) => [p, put(t)])));
  let branch = 'c0';
  commits.set(branch, { tree: first, message: 'initial' });
  const gh = {
    commits,
    /** While true every request fails as if the network were down. */
    down: false,
    /** Someone else commits to the branch (a coach chat, another phone): a file's new text, or null to delete it. */
    external(changes: Record<string, string | null>) {
      const t = new Map(trees.get(commits.get(branch)!.tree));
      for (const [p, text] of Object.entries(changes)) {
        if (text === null) t.delete(p);
        else t.set(p, put(text));
      }
      const id = `c${commits.size}`;
      commits.set(id, { tree: makeTree(t), message: 'elsewhere' });
      branch = id;
    },
    file: (path: string) => blobs.get(trees.get(commits.get(branch)!.tree)!.get(path) ?? ''),
    async handle(route: Route) {
      if (gh.down) return route.abort('internetdisconnected');
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname.replace('/repos/me/training', '');
      const json = (payload: unknown, code = 200) =>
        route.fulfill({
          status: code,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify(payload),
        });
      if (req.method() === 'OPTIONS')
        return route.fulfill({
          status: 204,
          headers: {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': '*',
            'access-control-allow-methods': '*',
          },
        });
      if (path === '') return json({ permissions: { push: true } });
      if (path === '/branches/main') return json({ name: 'main' });
      if (path === '/git/ref/heads/main') return json({ object: { sha: branch } });
      let m = /^\/git\/commits\/(\w+)$/.exec(path);
      if (m) return json({ tree: { sha: commits.get(m[1]!)!.tree } });
      m = /^\/git\/trees\/(\w+)$/.exec(path);
      if (m)
        return json({
          truncated: false,
          tree: [...trees.get(m[1]!)!].map(([p, s]) => ({ path: p, type: 'blob', sha: s })),
        });
      m = /^\/git\/blobs\/(\w+)$/.exec(path);
      if (m) return json({ encoding: 'base64', content: Buffer.from(blobs.get(m[1]!)!).toString('base64') });
      const body = req.postDataJSON() as Record<string, unknown>;
      if (path === '/git/blobs' && req.method() === 'POST')
        return json({ sha: put((body.content as string) ?? '') }, 201); // the write probe
      if (path === '/git/trees' && req.method() === 'POST') {
        const t = new Map(trees.get(body.base_tree as string));
        for (const e of body.tree as { path: string; content?: string; sha?: null }[]) {
          if (e.sha === null) t.delete(e.path);
          else t.set(e.path, put(e.content!));
        }
        return json({ sha: makeTree(t) }, 201);
      }
      if (path === '/git/commits' && req.method() === 'POST') {
        const id = `c${commits.size}`;
        commits.set(id, { tree: body.tree as string, message: body.message as string });
        return json({ sha: id }, 201);
      }
      if (path === '/git/refs/heads/main' && req.method() === 'PATCH') {
        branch = body.sha as string;
        return json({ object: { sha: branch } });
      }
      return json({ message: 'Not Found' }, 404);
    },
  };
  return gh;
}

let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const today = () => new Date().toISOString().slice(0, 10);

async function connect(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByRole('button', { name: 'Sync with GitHub' }).click();
  await page.getByLabel('Repository').fill('me/training');
  await page.getByLabel('Token').fill('github_pat_test');
  await page.getByRole('button', { name: 'Connect' }).click();
}

const FILES = {
  '.coach.json': '{ "schema": 1, "units": "kg", "default_athlete": "me", "athletes": { "me": { "name": "Me" } } }\n',
  'exercises.md': '| Exercise | Aliases |\n|---|---|\n| Bench Press | bench |\n',
};
const DAY = () => `athletes/me/log/${today()}.md`;

/** The catalog's name for Bench Press. The first set logged under it adds it as an alias on the Bench Press row of exercises.md, a second changed file. */
const BENCH = 'Barbell Bench Press - Medium Grip';

/** Log one set of Bench Press, 80 x 5, on today. */
async function logSet(page: Page) {
  await page.goto('/#/profile/quick-add');
  await pickExercise(page, 'Exercise', BENCH);
  await page.getByLabel('Weight (kg)', { exact: true }).fill('80');
  await page.getByLabel('Reps', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Save set' }).click();
  await expect(page.getByRole('status')).toContainText('80 × 5');
}

const status = (page: Page) => page.getByRole('status', { name: 'Sync status' });
const syncNow = (page: Page) => page.getByRole('button', { name: 'Sync now' }).click();

/** Connected, with one set synced, one more logged here and the same line changed on GitHub: a file that needs a choice. */
async function inConflict(page: Page) {
  const gh = fakeGitHub(FILES);
  await page.route('https://api.github.com/**', r => gh.handle(r));
  await connect(page);
  await logSet(page);
  await page.goto('/#/more/sync');
  await syncNow(page);
  await expect(status(page)).toContainText('Everything is synced');
  await logSet(page);
  gh.external({ [DAY()]: gh.file(DAY())!.replace('80x5', '80x3') });
  await page.goto('/#/more/sync');
  await syncNow(page);
  await expect(page.getByRole('region', { name: 'Files that need a choice' })).toBeVisible();
  return gh;
}

test(
  'connect a repo, log a set offline-first, then sync it as one commit',
  { tag: '@github-sync' },
  async ({ page }) => {
    const gh = fakeGitHub({
      '.coach.json':
        '{ "schema": 1, "units": "kg", "default_athlete": "me", "athletes": { "me": { "name": "Me" } } }\n',
      'exercises.md': '| Exercise | Aliases |\n|---|---|\n| Bench Press | bench |\n',
      'coach-ui/render.mjs': '// not data: never pulled\n',
    });
    await page.route('https://api.github.com/**', r => gh.handle(r));
    await connect(page);
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

    await page.goto('/#/profile/quick-add');
    await pickExercise(page, 'Exercise', BENCH);
    await page.getByLabel('Weight (kg)', { exact: true }).fill('80');
    await page.getByLabel('Reps', { exact: true }).fill('5');
    await page.getByRole('button', { name: 'Save set' }).click();
    await expect(page.getByRole('status')).toContainText('80 × 5');
    // Quick add keeps the weight for the next set but clears the reps, so type them again.
    await page.getByLabel('Reps', { exact: true }).fill('5');
    await page.getByRole('button', { name: 'Save set' }).click();
    expect(gh.commits.size).toBe(1); // nothing pushed per set

    await page.goto('/#/more/sync');
    const card = status(page);
    await expect(card).toContainText('me/training · main');
    await expect(card).toContainText('2 changes waiting to sync');
    await syncNow(page);
    await expect(card).toContainText('Everything is synced');
    expect(gh.commits.size).toBe(2); // two sets, one commit
    expect([...gh.commits.values()][1]!.message).toBe(`Log ${today()} and 1 more file (TallyLift, browser)`);
    expect(gh.file(`athletes/me/log/${today()}.md`)).toMatch(/: 80x5, 80x5/);
    expect(
      await page.evaluate(() =>
        Object.keys(JSON.parse(localStorage.getItem('tallylift.githubFiles:me/training@main') ?? '{}')),
      ),
    ).not.toContain('coach-ui/render.mjs');
  },
);

test(
  'a token an older version saved in localStorage moves to the secret store and sync still works',
  { tag: '@github-sync' },
  async ({ page }) => {
    const gh = fakeGitHub(FILES);
    await page.route('https://api.github.com/**', r => gh.handle(r));
    const savedAck = JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T00:00:00.000Z' });
    await page.addInitScript(ack => {
      if (localStorage.getItem('tallylift.github') || localStorage.getItem('tallylift.dataDir')) return;
      localStorage.setItem('tallylift.disclaimer', ack);
      localStorage.setItem('tallylift.dataDir', 'github:me/training@main');
      localStorage.setItem(
        'tallylift.github',
        JSON.stringify({
          state: { config: { owner: 'me', repo: 'training', branch: 'main', token: 'github_pat_old' } },
          version: 1,
        }),
      );
    }, savedAck);
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    const saved = await page.evaluate(() => ({
      config: localStorage.getItem('tallylift.github'),
      secret: localStorage.getItem('tallylift.secret.tallylift.github-token'),
    }));
    expect(saved.secret).toBe('github_pat_old');
    expect(saved.config).not.toContain('github_pat_old');
    await logSet(page);
    await page.goto('/#/more/sync');
    await syncNow(page);
    await expect(status(page)).toContainText('Everything is synced');
    expect(gh.file(DAY())).toMatch(/: 80x5/);
  },
);

test('a bad token is refused with a clear message and nothing is saved', { tag: '@github-sync' }, async ({ page }) => {
  await page.route('https://api.github.com/**', r =>
    r.fulfill({
      status: 401,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: '{"message":"Bad credentials"}',
    }),
  );
  await connect(page);
  await expect(page.getByRole('alert')).toContainText("didn't accept that token");
  expect(await page.evaluate(() => localStorage.getItem('tallylift.github'))).toBeNull();
});

test(
  'disconnect forgets the token but keeps unsynced sets; reconnecting pushes them',
  { tag: '@github-sync' },
  async ({ page }) => {
    const gh = fakeGitHub({
      '.coach.json': '{ "default_athlete": "me" }\n',
      'exercises.md': '| Exercise | Aliases |\n|---|---|\n| Bench Press | bench |\n',
    });
    await page.route('https://api.github.com/**', r => gh.handle(r));
    await connect(page);
    await page.goto('/#/profile/quick-add');
    await page.getByLabel('Weight (kg)', { exact: true }).fill('80');
    await page.getByLabel('Reps', { exact: true }).fill('5');
    await page.getByRole('button', { name: 'Save set' }).click();
    await expect(page.getByRole('status')).toContainText('80 × 5');
    await page.goto('/#/more/sync');
    await page.getByRole('button', { name: 'Disconnect' }).click();
    await expect(page.getByText(/stay on this device and sync when you connect this repository again/)).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Disconnect' }).click();
    await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('tallylift.github'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('tallylift.secret.tallylift.github-token'))).toBeNull();
    expect(gh.commits.size).toBe(1);
    await connect(page); // same repo: the queue is still there, and the first sync pushes it
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect.poll(() => gh.commits.size).toBe(2);
    expect(gh.file(`athletes/me/log/${today()}.md`)).toMatch(/: 80x5/);
  },
);

test('a read-only or classic token is refused before anything is saved', { tag: '@github-sync' }, async ({ page }) => {
  const gh = fakeGitHub({ '.coach.json': '{}\n' });
  await page.route('https://api.github.com/**', r =>
    r.request().method() === 'POST'
      ? r.fulfill({
          status: 403,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: '{"message":"Resource not accessible by personal access token"}',
        })
      : gh.handle(r),
  );
  await connect(page);
  await expect(page.getByRole('alert')).toContainText('can read the repository but not write');
  await page.getByLabel('Token').fill('ghp_classic');
  await page.getByRole('button', { name: 'Connect' }).click();
  await expect(page.getByRole('alert')).toContainText('classic token');
  expect(await page.evaluate(() => localStorage.getItem('tallylift.github'))).toBeNull();
});

test('the sync screen shows synced, waiting and unreachable', { tag: '@github-sync' }, async ({ page }) => {
  const gh = fakeGitHub(FILES);
  await page.route('https://api.github.com/**', r => gh.handle(r));
  await connect(page);
  await page.goto('/#/more/sync');
  await expect(page.getByRole('heading', { level: 1, name: 'GitHub sync' })).toBeVisible();
  await expect(status(page)).toContainText('Everything is synced');
  await logSet(page);
  await page.goto('/#/more/sync');
  await expect(status(page)).toContainText('2 changes waiting to sync');
  gh.down = true;
  await syncNow(page);
  await expect(status(page)).toContainText('Offline: changes are kept on this device');
  await expect(status(page)).toContainText('2 changes waiting to sync'); // nothing was lost
  gh.down = false;
  await syncNow(page);
  await expect(status(page)).toContainText('Everything is synced');
});

test('Back goes up to More, and More lists GitHub sync', { tag: '@github-sync' }, async ({ page }) => {
  const gh = fakeGitHub(FILES);
  await page.route('https://api.github.com/**', r => gh.handle(r));
  await connect(page);
  await page.goto('/#/more');
  await page.getByRole('link', { name: 'GitHub sync' }).click();
  await expect(page).toHaveURL(/#\/more\/sync$/);
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/more$/);
});

test(
  'a conflict: More counts it, and Keep mine pushes this device’s file',
  { tag: '@github-sync' },
  async ({ page }) => {
    const gh = await inConflict(page);
    await expect(status(page)).toContainText('1 file needs you to pick a copy');
    await page.goto('/#/more');
    await expect(page.getByRole('link', { name: 'GitHub sync' })).toContainText('1 file needs your choice');
    await page.getByRole('link', { name: 'GitHub sync' }).click();
    await page.getByRole('button', { name: 'Keep mine' }).click();
    await expect(status(page)).toContainText('Everything is synced');
    await expect(page.getByRole('region', { name: 'Files that need a choice' })).toHaveCount(0);
    expect(gh.file(DAY())).toMatch(/: 80x5, 80x5/);
    await page.goto('/#/more');
    await expect(page.getByRole('link', { name: 'GitHub sync' })).not.toContainText('needs your choice');
  },
);

test(
  "Keep GitHub's sets this device's file aside, and Put back returns it",
  { tag: '@github-sync' },
  async ({ page }) => {
    const gh = await inConflict(page);
    await page.getByRole('button', { name: "Keep GitHub's" }).click();
    await expect(page.getByRole('region', { name: 'Files that need a choice' })).toHaveCount(0);
    const copies = page.getByRole('region', { name: 'Set-aside copies' });
    await expect(copies).toContainText('set aside');
    expect(gh.file(DAY())).toMatch(/: 80x3/);
    await copies.getByRole('button', { name: 'Put back' }).click();
    await expect(copies).toHaveCount(0);
    await expect(status(page)).toContainText('1 change waiting to sync');
  },
);

test('a set-aside copy can be deleted', { tag: '@github-sync' }, async ({ page }) => {
  await inConflict(page);
  await page.getByRole('button', { name: "Keep GitHub's" }).click();
  const copies = page.getByRole('region', { name: 'Set-aside copies' });
  await copies.getByRole('button', { name: 'Delete' }).click();
  await expect(copies).toHaveCount(0);
  await expect(status(page)).toContainText('Everything is synced');
});

test(
  'without sync, More still has GitHub sync and #/more/sync is the connect step (#761)',
  { tag: '@github-sync' },
  async ({ page }) => {
    await page.goto('/');
    await startSample(page);
    await page.goto('/#/more');
    await page.getByRole('link', { name: /^GitHub sync/ }).click();
    await expect(page).toHaveURL(/#\/more\/sync$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Sync with GitHub' })).toBeVisible();
    await expect(page.getByLabel('Repository')).toBeVisible();
    await page.getByRole('link', { name: 'Back' }).click(); // in the title bar (#930)
    await expect(page).toHaveURL(/#\/more$/);
  },
);
