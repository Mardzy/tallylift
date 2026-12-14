import { describe, expect, it, vi } from "vitest";
import { createFsStore } from "../lib/store/fs-store.ts";
import { gitBlobSha } from "../lib/store/git-sha.ts";
import { githubApi, parseRepo, type FileChange, type Head, type RepoApi } from "../lib/store/github-api.ts";
import { memoryFs } from "../lib/store/memory-fs.ts";
import { commitMessage, syncedFs, type SyncState } from "../lib/store/synced-fs.ts";

/** GitHub in memory: commits, trees and blobs keyed by fake shas. */
class FakeGitHub implements RepoApi {
  blobs = new Map<string, string>();
  trees = new Map<string, Map<string, string>>();
  commits = new Map<string, { tree: string; message: string; parent: string | null }>();
  branch = "";
  offline = false;
  /** Before the next moveBranch, someone else pushes these changes. */
  raceWith: Record<string, string | null> | null = null;
  private n = 0;

  constructor(files: Record<string, string>) {
    this.branch = this.make(null, files, "initial");
  }
  private check() {
    if (this.offline) throw new TypeError("fetch failed");
  }
  private make(parent: string | null, changes: Record<string, string | null>, message: string): string {
    const tree = new Map(parent ? this.trees.get(this.commits.get(parent)!.tree) : []);
    for (const [path, text] of Object.entries(changes)) {
      if (text === null) tree.delete(path);
      else {
        const sha = `blob:${text}`; // stand-in sha; real git shas are checked against gitBlobSha below
        this.blobs.set(sha, text);
        tree.set(path, sha);
      }
    }
    const treeSha = `tree${++this.n}`;
    this.trees.set(treeSha, tree);
    const sha = `commit${this.n}`;
    this.commits.set(sha, { tree: treeSha, message, parent });
    return sha;
  }
  /** Someone else (the laptop, a coach chat) pushes. */
  external(changes: Record<string, string | null>) {
    this.branch = this.make(this.branch, changes, "external");
  }
  file(path: string) {
    const sha = this.trees.get(this.commits.get(this.branch)!.tree)!.get(path);
    return sha ? this.blobs.get(sha) : undefined;
  }
  /** Commits made by the app (not the initial or external ones). */
  appCommits() {
    return [...this.commits.values()].filter((c) => c.message !== "initial" && c.message !== "external");
  }

  async head(): Promise<Head> {
    this.check();
    return { commit: this.branch, tree: this.commits.get(this.branch)!.tree };
  }
  async tree(sha: string) {
    this.check();
    return new Map(this.trees.get(sha));
  }
  async blob(sha: string) {
    this.check();
    const b = this.blobs.get(sha);
    if (b === undefined) throw new Error(`no blob ${sha}`);
    return b;
  }
  async commit(parent: Head, changes: FileChange[], message: string) {
    this.check();
    return this.make(parent.commit, Object.fromEntries(changes.map((c) => [c.path, c.text])), message);
  }
  async moveBranch(commit: string) {
    this.check();
    if (this.raceWith) {
      this.external(this.raceWith);
      this.raceWith = null;
    }
    if (this.commits.get(commit)!.parent !== this.branch) return false;
    this.branch = commit;
    return true;
  }
}

// The fake uses "blob:<text>" as the sha; make the sync agree by hashing the same way.
vi.mock("../lib/store/git-sha.ts", async (orig) => ({ ...(await orig<typeof import("../lib/store/git-sha.ts")>()), gitBlobSha: async (t: string) => `blob:${t}` }));

const COACH = '{"default_athlete":"me"}\n';
const DAY = "athletes/me/log/2026-12-14.md";
const LOG = "# 2026-12-14 — Push\n\n## Plan\n- Bench: 80x5, 80x5\n- Row: 60x8, 60x8\n\n## Actual\n";

function setup(files: Record<string, string> = { ".coach.json": COACH, [DAY]: LOG, "README.md": "code, not data\n" }) {
  const gh = new FakeGitHub(files);
  const local = memoryFs();
  let saved: SyncState | null = null;
  const fs = syncedFs(local, gh, { load: () => saved, save: (s) => void (saved = structuredClone(s)) }, { now: () => new Date("2026-12-14T12:00:00Z") });
  const store = createFsStore(fs, {});
  return { gh, local, fs, store, saved: () => saved };
}

describe("GitHub sync", () => {
  it("first sync pulls only the coach data files", async () => {
    const { gh, local, fs } = setup();
    const r = await fs.sync();
    expect(r).toMatchObject({ ok: true, pushed: 0, pulled: 2 });
    expect(local.files).toEqual({ ".coach.json": COACH, [DAY]: LOG });
    expect(gh.appCommits()).toHaveLength(0);
    expect(fs.state().lastSync).toBe("2026-12-14T12:00:00.000Z");
  });

  it("queues local writes and pushes them as one commit", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
    await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
    expect(Object.keys(fs.state().pending)).toEqual([DAY]);
    expect(gh.file(DAY)).toBe(LOG); // nothing pushed yet
    const r = await fs.sync();
    expect(r).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.appCommits()).toHaveLength(1);
    expect(gh.appCommits()[0]!.message).toBe("Log 2026-12-14 (TallyLift)");
    expect(gh.file(DAY)).toContain("- Bench: 80x5, 80x5");
    expect(fs.state().pending).toEqual({});
  });

  it("ten sets logged offline become one commit when back online", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    gh.offline = true;
    for (let i = 0; i < 5; i++) {
      await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
      await store.appendSet("me", "2026-12-14", "Row", "60", "8");
    }
    const off = await fs.sync();
    expect(off).toMatchObject({ ok: false, offline: true });
    expect(fs.state().lastError).toMatch(/Offline/);
    expect(Object.keys(fs.state().pending)).toEqual([DAY]);
    gh.offline = false;
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.appCommits()).toHaveLength(1);
    expect(gh.file(DAY)).toContain("- Row: 60x8, 60x8, 60x8, 60x8, 60x8");
  });

  it("pulls a session planned elsewhere and a deleted file", async () => {
    const { gh, local, fs } = setup();
    await fs.sync();
    const next = "athletes/me/log/2026-12-16.md";
    gh.external({ [next]: "# 2026-12-16 — Pull\n", [DAY]: null });
    expect(await fs.sync()).toMatchObject({ ok: true, pulled: 2 });
    expect(local.files[next]).toBe("# 2026-12-16 — Pull\n");
    expect(DAY in local.files).toBe(false);
  });

  it("merges a stale file when GitHub changed other lines", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
    gh.external({ [DAY]: LOG.replace("- Row: 60x8, 60x8", "- Row: 62.5x8, 62.5x8") }); // the coach changed the plan
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1, conflicts: [] });
    const text = gh.file(DAY)!;
    expect(text).toContain("- Row: 62.5x8, 62.5x8");
    expect(text).toContain("## Actual\n- Bench: 80x5");
    expect(await fs.readText(DAY)).toBe(text);
    expect(fs.state().pending).toEqual({});
  });

  it("holds a real conflict and resolves it either way", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    const theirs = LOG + "- Bench: 80x3\n";
    for (const keep of ["mine", "theirs"] as const) {
      await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
      const mine = await fs.readText(DAY);
      gh.external({ [DAY]: theirs });
      const r = await fs.sync();
      expect(r).toMatchObject({ ok: true, pushed: 0, conflicts: [DAY] });
      expect(gh.file(DAY)).toBe(theirs); // GitHub's copy untouched
      expect(await fs.readText(DAY)).toBe(mine); // and so is mine
      await fs.resolve(DAY, keep);
      expect(fs.state().conflicts).toEqual({});
      await fs.sync();
      expect(gh.file(DAY)).toBe(keep === "mine" ? mine : theirs);
      expect(await fs.readText(DAY)).toBe(keep === "mine" ? mine : theirs);
      gh.external({ [DAY]: LOG }); // reset for the second round
      await fs.sync();
    }
  });

  it("retries when someone pushes between the commit and the branch update", async () => {
    const { gh, fs, store } = setup();
    await fs.sync();
    await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
    gh.raceWith = { "athletes/me/program.md": "# Program\n" };
    expect(await fs.sync()).toMatchObject({ ok: true, pushed: 1 });
    expect(gh.file("athletes/me/program.md")).toBe("# Program\n");
    expect(gh.file(DAY)).toContain("- Bench: 80x5");
    expect(await fs.readText("athletes/me/program.md")).toBe("# Program\n");
  });

  it("keeps the queue across restarts", async () => {
    const { gh, fs, store, local, saved } = setup();
    await fs.sync();
    gh.offline = true;
    await store.appendSet("me", "2026-12-14", "Bench", "80", "5");
    const again = syncedFs(local, gh, { load: saved, save: () => {} });
    gh.offline = false;
    expect(await again.sync()).toMatchObject({ ok: true, pushed: 1 });
  });

  it("a delete is pushed as a delete", async () => {
    const { gh, fs } = setup();
    await fs.sync();
    await fs.remove(DAY);
    await fs.sync();
    expect(gh.file(DAY)).toBeUndefined();
  });
});

describe("commit messages", () => {
  it("names the log days, or counts files", () => {
    expect(commitMessage(["athletes/p/log/2026-12-14.md"], "Android")).toBe("Log 2026-12-14 (TallyLift, Android)");
    expect(commitMessage(["athletes/p/log/2026-12-14.md", "athletes/p/program.md"])).toBe("Log 2026-12-14 and 1 more file (TallyLift)");
    expect(commitMessage(["athletes/p/program.md"])).toBe("Update athletes/p/program.md (TallyLift)");
  });
});

describe("GitHub REST client", () => {
  it("parses repo names and URLs", () => {
    expect(parseRepo("mardzy/training")).toEqual({ owner: "mardzy", repo: "training" });
    expect(parseRepo("https://github.com/Mardzy/training.git")).toEqual({ owner: "Mardzy", repo: "training" });
    expect(parseRepo("training")).toBeNull();
  });

  it("writes a batch as tree, commit and a non-forced branch update", async () => {
    const calls: { method: string; url: string; body: unknown }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ method: init.method!, url, body: init.body ? JSON.parse(init.body as string) : undefined });
      const json = url.endsWith("/git/trees") ? { sha: "t2" } : url.endsWith("/git/commits") ? { sha: "c2" } : {};
      return new Response(JSON.stringify(json), { status: 200 });
    }) as typeof fetch;
    const api = githubApi({ owner: "o", repo: "r", branch: "main" }, "tok", fake);
    const sha = await api.commit({ commit: "c1", tree: "t1" }, [{ path: "a.md", text: "x\n" }, { path: "b.md", text: null }], "msg");
    expect(sha).toBe("c2");
    expect(await api.moveBranch("c2")).toBe(true);
    expect(calls.map((c) => `${c.method} ${c.url.replace("https://api.github.com/repos/o/r", "")}`)).toEqual(["POST /git/trees", "POST /git/commits", "PATCH /git/refs/heads/main"]);
    expect(calls[0]!.body).toEqual({ base_tree: "t1", tree: [{ path: "a.md", mode: "100644", type: "blob", content: "x\n" }, { path: "b.md", mode: "100644", type: "blob", sha: null }] });
    expect(calls[1]!.body).toEqual({ message: "msg", tree: "t2", parents: ["c1"] });
    expect(calls[2]!.body).toEqual({ sha: "c2", force: false });
  });

  it("reports a non-fast-forward as false and a bad token clearly", async () => {
    const status = (s: number) => (async () => new Response(JSON.stringify({ message: "nope" }), { status: s })) as unknown as typeof fetch;
    expect(await githubApi({ owner: "o", repo: "r", branch: "main" }, "t", status(422)).moveBranch("c")).toBe(false);
    await expect(githubApi({ owner: "o", repo: "r", branch: "main" }, "t", status(401)).checkAccess()).rejects.toThrow(/didn't accept that token/);
  });
});

describe("git blob sha", () => {
  it("matches git hash-object", async () => {
    const { gitBlobSha: real } = await vi.importActual<typeof import("../lib/store/git-sha.ts")>("../lib/store/git-sha.ts");
    expect(await real("hello\n")).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
    expect(gitBlobSha).toBeDefined();
  });
});
