// The few GitHub REST calls the sync needs: read a branch, list its files, read a blob, and write several files
// in one commit (git data API: tree, commit, fast-forward the branch). `fetch` is injected so tests and the
// Tauri HTTP plugin can stand in for the browser's.
import { fromBase64 } from './git-sha.ts';

export interface RepoRef {
  owner: string;
  repo: string;
  branch: string;
}

export interface Head {
  commit: string;
  tree: string;
}

export interface FileChange {
  path: string;
  /** New text, or null to delete the file. */
  text: string | null;
}

/** What the sync needs from GitHub. `githubApi` is the real one; tests use an in-memory fake. */
export interface RepoApi {
  /** The branch's latest commit and its tree. */
  head(): Promise<Head>;
  /** Every file in a tree (recursive): path → blob sha. */
  tree(treeSha: string): Promise<Map<string, string>>;
  /** A file's text by blob sha. */
  blob(sha: string): Promise<string>;
  /** Write a commit on top of `parent` with these changes. Returns the new commit sha (the branch is not moved yet). */
  commit(parent: Head, changes: FileChange[], message: string): Promise<string>;
  /** Fast-forward the branch to `commit`. False when the branch moved on since `parent` (someone else pushed). */
  moveBranch(commit: string): Promise<boolean>;
}

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** True for "no network" (fetch throws a TypeError), as opposed to GitHub saying no. */
export const isOffline = (e: unknown): boolean => e instanceof TypeError;

const API = 'https://api.github.com';

/** The part of `GET /repos/{owner}/{repo}` the app reads. */
interface RepoInfo {
  permissions?: { push?: boolean };
  /** Only `false` is public: a response without the flag is not treated as public. */
  private?: boolean;
}

/** "owner/repo" or a github.com URL → owner and repo; null when it doesn't look like one. */
export function parseRepo(input: string): { owner: string; repo: string } | null {
  const m = /^(?:https?:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(input.trim());
  return m ? { owner: m[1]!, repo: m[2]! } : null;
}

export function githubApi(
  ref: RepoRef,
  token: string,
  fetchFn: typeof fetch = (...a) => fetch(...a),
): RepoApi & {
  /** Check the token on connect: the repo exists, the token can push, and the branch exists. Throws a readable error. */
  checkAccess(): Promise<{ isPublic: boolean }>;
  /** Whether anyone can read the repository. False when GitHub did not say, so a missing answer never raises a warning. */
  isPublic(): Promise<boolean>;
} {
  const base = `${API}/repos/${ref.owner}/${ref.repo}`;
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchFn(`${base}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: 'no-store',
    });
    if (!res.ok) {
      let detail = '';
      try {
        detail = ((await res.json()) as { message?: string }).message ?? '';
      } catch {
        /* no body */
      }
      throw new GitHubError(`GitHub ${res.status}${detail ? `: ${detail}` : ''}`, res.status);
    }
    return (await res.json()) as T;
  }
  const branch = encodeURIComponent(ref.branch);

  return {
    async checkAccess() {
      if (/^ghp_/.test(token))
        throw new Error(
          "That's a classic token, which can reach every repository you own. Make a fine-grained token (it starts with github_pat_) that can reach your repository instead.",
        );
      let repo: RepoInfo;
      try {
        repo = await call('GET', '');
      } catch (e) {
        if (e instanceof GitHubError && e.status === 401)
          throw new Error("GitHub didn't accept that token. Check it was copied in full and hasn't expired.", {
            cause: e,
          });
        if (e instanceof GitHubError && e.status === 404)
          throw new Error(
            `Can't see ${ref.owner}/${ref.repo}. Check the name, and that the token has access to that repository.`,
            { cause: e },
          );
        if (isOffline(e)) throw new Error("Can't reach GitHub. Check your connection and try again.", { cause: e });
        throw e;
      }
      if (repo.permissions && repo.permissions.push === false)
        throw new Error("Your GitHub account can't write to that repository.");
      try {
        await call('GET', `/branches/${branch}`);
      } catch (e) {
        if (e instanceof GitHubError && e.status === 404)
          throw new Error(`The repository has no branch called "${ref.branch}".`, { cause: e });
        throw e;
      }
      // `permissions` above is the account's role, not the token's. Prove the token can write: an empty blob needs
      // Contents: write and changes nothing (it is not referenced by any commit).
      try {
        await call('POST', '/git/blobs', { content: '', encoding: 'utf-8' });
      } catch (e) {
        if (e instanceof GitHubError && (e.status === 403 || e.status === 404))
          throw new Error('That token can read the repository but not write to it. Give it Contents: Read and write.', {
            cause: e,
          });
        throw e;
      }
      return { isPublic: repo.private === false };
    },

    async isPublic() {
      return (await call<RepoInfo>('GET', '')).private === false;
    },

    async head() {
      const r = await call<{ object: { sha: string } }>('GET', `/git/ref/heads/${branch}`);
      const c = await call<{ tree: { sha: string } }>('GET', `/git/commits/${r.object.sha}`);
      return { commit: r.object.sha, tree: c.tree.sha };
    },

    async tree(treeSha) {
      const t = await call<{ tree: { path: string; type: string; sha: string }[]; truncated: boolean }>(
        'GET',
        `/git/trees/${treeSha}?recursive=1`,
      );
      if (t.truncated) throw new Error('The repository is too big to list in one go; sync needs a smaller repo.');
      return new Map(t.tree.filter(e => e.type === 'blob').map(e => [e.path, e.sha]));
    },

    async blob(sha) {
      const b = await call<{ content: string; encoding: string }>('GET', `/git/blobs/${sha}`);
      if (b.encoding !== 'base64') return b.content;
      return fromBase64(b.content);
    },

    async commit(parent, changes, message) {
      const tree = await call<{ sha: string }>('POST', '/git/trees', {
        base_tree: parent.tree,
        tree: changes.map(c =>
          c.text === null
            ? { path: c.path, mode: '100644', type: 'blob', sha: null }
            : { path: c.path, mode: '100644', type: 'blob', content: c.text },
        ),
      });
      const commit = await call<{ sha: string }>('POST', '/git/commits', {
        message,
        tree: tree.sha,
        parents: [parent.commit],
      });
      return commit.sha;
    },

    async moveBranch(commit) {
      try {
        await call('PATCH', `/git/refs/heads/${branch}`, { sha: commit, force: false });
        return true;
      } catch (e) {
        if (e instanceof GitHubError && e.status === 422 && /fast.?forward/i.test(e.message)) return false; // the branch moved on
        throw e;
      }
    },
  };
}
