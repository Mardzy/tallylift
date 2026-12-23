import { gitBlobSha, toBase64 } from '../../lib/store/git-sha';

/**
 * Just enough of the GitHub REST API for the sync stories: one repository (`me/training`), one branch (`main`)
 * and the git data endpoints the sync uses. The same fake as `e2e/github-sync.spec.ts`, but answering `fetch` in the
 * page, since a story cannot use Playwright's `page.route`. It holds the files it is given (the made-up sample data).
 */
export const REPO = 'me/training';
/** The same repository under another name, which GitHub says is public (`private: false`). */
export const PUBLIC_REPO = 'me/open-training';
/** A token the fake accepts; any other fine-grained token is refused with 401, and a classic one by the app itself. */
export const GOOD_TOKEN = 'github_pat_story';

type Tree = Map<string, string>;

export interface FakeGitHub {
  /** Commits made on the branch so far, oldest first (the first is the repository's own). */
  commits: () => { message: string }[];
  /** While true every request fails as if the network were down. */
  down: boolean;
  /** Someone else commits to the branch (a coach chat, another phone): a file's new text, or null to delete it. */
  external: (changes: Record<string, string | null>) => Promise<void>;
  /** A file's text on the branch now. */
  file: (path: string) => string | undefined;
  /** Resolves once no request is being answered. */
  idle: () => Promise<void>;
}

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });

/** The `fetch` the page had before any fake, and how many fakes are installed. */
let original: typeof fetch | undefined;
/** The window `original` was taken from, so the restore lands there even if a deferred undo runs after it is gone. */
let patched: Window | undefined;
let installed = 0;

/**
 * Put the fake in front of `fetch` for `https://api.github.com/repos/me/training`; every other request goes to the real
 * `fetch`. Returns the fake, for a story's setup to change what it holds, and the undo, which puts the real `fetch` back.
 */
export function installFakeGitHub(files: Record<string, string>): { gh: FakeGitHub; undo: () => void } {
  const blobs = new Map<string, string>();
  const trees = new Map<string, Tree>();
  const commits = new Map<string, { tree: string; message: string }>();
  let branch = 'c0';
  let seeded = false;
  const put = async (text: string) => {
    const sha = await gitBlobSha(text);
    blobs.set(sha, text);
    return sha;
  };
  const makeTree = (entries: Tree) => {
    const id = `tree${trees.size + 1}`;
    trees.set(id, entries);
    return id;
  };
  const seed = async () => {
    if (seeded) return;
    seeded = true;
    const first: Tree = new Map();
    for (const [path, text] of Object.entries(files)) first.set(path, await put(text));
    commits.set(branch, { tree: makeTree(first), message: 'initial' });
  };
  const head = () => commits.get(branch)!;

  let inFlight = 0;
  let waiting: (() => void)[] = [];
  const gh: FakeGitHub = {
    idle: () => (inFlight === 0 ? Promise.resolve() : new Promise<void>(done => waiting.push(done))),
    commits: () => [...commits.values()],
    down: false,
    async external(changes) {
      await seed();
      const t = new Map(trees.get(head().tree));
      for (const [path, text] of Object.entries(changes)) {
        if (text === null) t.delete(path);
        else t.set(path, await put(text));
      }
      const id = `c${commits.size}`;
      commits.set(id, { tree: makeTree(t), message: 'elsewhere' });
      branch = id;
    },
    file: path => blobs.get(trees.get(head().tree)?.get(path) ?? ''),
  };

  async function handle(request: Request): Promise<Response> {
    if (gh.down) throw new TypeError('Failed to fetch');
    if (request.headers.get('authorization') !== `Bearer ${GOOD_TOKEN}`)
      return json({ message: 'Bad credentials' }, 401);
    await seed();
    const path = new URL(request.url).pathname.replace(`/repos/${REPO}`, '').replace(`/repos/${PUBLIC_REPO}`, '');
    const isPublic = request.url.startsWith(`https://api.github.com/repos/${PUBLIC_REPO}`);
    const method = request.method;
    if (path === '') return json({ permissions: { push: true }, private: !isPublic });
    if (path === '/branches/main') return json({ name: 'main' });
    if (path === '/git/ref/heads/main') return json({ object: { sha: branch } });
    let m = /^\/git\/commits\/(\w+)$/.exec(path);
    if (m) return json({ tree: { sha: commits.get(m[1]!)!.tree } });
    m = /^\/git\/trees\/(\w+)$/.exec(path);
    if (m)
      return json({
        truncated: false,
        tree: [...trees.get(m[1]!)!].map(([p, sha]) => ({ path: p, type: 'blob', sha })),
      });
    m = /^\/git\/blobs\/(\w+)$/.exec(path);
    if (m) return json({ encoding: 'base64', content: toBase64(blobs.get(m[1]!)!) });
    const body = method === 'GET' ? {} : ((await request.json()) as Record<string, unknown>);
    if (path === '/git/blobs' && method === 'POST')
      return json({ sha: await put((body.content as string) ?? '') }, 201); // the write probe
    if (path === '/git/trees' && method === 'POST') {
      const t = new Map(trees.get(body.base_tree as string));
      for (const e of body.tree as { path: string; content?: string; sha?: null }[]) {
        if (e.sha === null) t.delete(e.path);
        else t.set(e.path, await put(e.content!));
      }
      return json({ sha: makeTree(t) }, 201);
    }
    if (path === '/git/commits' && method === 'POST') {
      const id = `c${commits.size}`;
      commits.set(id, { tree: body.tree as string, message: body.message as string });
      return json({ sha: id }, 201);
    }
    if (path === '/git/refs/heads/main' && method === 'PATCH') {
      branch = body.sha as string;
      return json({ object: { sha: branch } });
    }
    return json({ message: 'Not Found' }, 404);
  }

  // The real `fetch` is captured once, by the first fake installed, and put back when the last one is undone, so
  // overlapping installs (a story's deferred undo running after the next story's install) never leave a stale fake.
  if (!original) {
    original = window.fetch;
    patched = window;
  }
  const bound = original.bind(window);
  const ours: typeof fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (![REPO, PUBLIC_REPO].some(repo => url.startsWith(`https://api.github.com/repos/${repo}`)))
      return bound(input, init);
    inFlight++;
    return handle(new Request(input, init)).finally(() => {
      if (--inFlight > 0) return;
      const done = waiting;
      waiting = [];
      done.forEach(resolve => resolve());
    });
  };
  window.fetch = ours;
  installed++;
  let undone = false;
  return {
    gh,
    undo: () => {
      if (undone) return;
      undone = true;
      if (--installed > 0 || !original) return;
      // `patched`, not `window`: a deferred undo can run after the test environment is torn down, when `window` is gone.
      if (patched) patched.fetch = original;
      original = undefined;
      patched = undefined;
    },
  };
}
