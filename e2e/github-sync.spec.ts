import { createHash } from 'node:crypto';
import { expect, test, type Page, type Route } from '@playwright/test';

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
    file: (path: string) => blobs.get(trees.get(commits.get(branch)!.tree)!.get(path) ?? ''),
    async handle(route: Route) {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname.replace('/repos/me/training', '');
      const json = (body: unknown, status = 200) =>
        route.fulfill({
          status,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify(body),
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
        return json({ sha: put((body['content'] as string) ?? '') }, 201); // the write probe
      if (path === '/git/trees' && req.method() === 'POST') {
        const t = new Map(trees.get(body['base_tree'] as string));
        for (const e of body['tree'] as { path: string; content?: string; sha?: null }[]) {
          if (e.sha === null) t.delete(e.path);
          else t.set(e.path, put(e.content!));
        }
        return json({ sha: makeTree(t) }, 201);
      }
      if (path === '/git/commits' && req.method() === 'POST') {
        const id = `c${commits.size}`;
        commits.set(id, { tree: body['tree'] as string, message: body['message'] as string });
        return json({ sha: id }, 201);
      }
      if (path === '/git/refs/heads/main' && req.method() === 'PATCH') {
        branch = body['sha'] as string;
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
    await page.getByLabel(/Weight/).fill('80');
    await page.getByLabel('Reps').fill('5');
    await page.getByRole('button', { name: 'Save set' }).click();
    await expect(page.getByRole('status')).toContainText('80x5');
    await page.getByRole('button', { name: 'Save set' }).click();
    expect(gh.commits.size).toBe(1); // nothing pushed per set

    await page.goto('/#/profile/settings');
    const card = page.getByRole('region', { name: 'GitHub sync' });
    await expect(card).toContainText('me/training · main');
    await expect(card).toContainText('1 change waiting to sync');
    await card.getByRole('button', { name: 'Sync now' }).click();
    await expect(card).toContainText('Everything is synced');
    expect(gh.commits.size).toBe(2); // two sets, one commit
    expect([...gh.commits.values()][1]!.message).toBe(`Log ${today()} (TallyLift, browser)`);
    expect(gh.file(`athletes/me/log/${today()}.md`)).toMatch(/: 80x5, 80x5/);
    expect(
      await page.evaluate(() =>
        Object.keys(JSON.parse(localStorage.getItem('tallylift.githubFiles:me/training@main') ?? '{}')),
      ),
    ).not.toContain('coach-ui/render.mjs');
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
    await page.getByLabel(/Weight/).fill('80');
    await page.getByLabel('Reps').fill('5');
    await page.getByRole('button', { name: 'Save set' }).click();
    await expect(page.getByRole('status')).toContainText('80x5');
    await page.goto('/#/profile/settings');
    await page.getByRole('button', { name: 'Disconnect' }).click();
    await expect(page.getByText(/stay on this device and sync when you connect this repository again/)).toBeVisible();
    await page.getByRole('button', { name: 'Disconnect' }).last().click();
    await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('tallylift.github'))).toBeNull();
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
