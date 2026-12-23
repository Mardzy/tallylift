# Development

Everything technical about TallyLift lives here and in the docs it links to. The [README](../README.md) is the product
pitch.

TallyLift is a Tauri 2 shell (Mac and Android) around a React UI that started as the `training` repo's `coach-ui`. It
reads and writes the coach plugin's markdown data folder, the same one the coach plugin uses, so a set logged in the
app is a line the coach can read, and the coach's next plan shows up in the app.

## Quick start

```sh
pnpm install
pnpm web         # http://localhost:5173
pnpm storybook   # http://localhost:6006, the component stories (theme and left-handed in the toolbar)
```

The browser demo runs on fake sample data (athlete "Sam"), kept in your browser's localStorage. Nothing is written to
disk; clear the site's data to reset it. First time with pnpm or Node? See [CONTRIBUTING.md](../CONTRIBUTING.md#setup).

`pnpm build-storybook` writes `storybook-static/` (with `index.json`, the list of stories). Viewports are the visual
tests' sizes (`e2e/visual/sizes.ts`).

Without a dev server, an agent can run one story or look at renders: `pnpm stories:run <story-id>` runs the story's
`play` function and prints PASS or FAIL (a story with no `play` passes once it renders), the console errors and a screenshot path (exit 1 on FAIL), and
`pnpm stories:shots <story-id | area>` writes a PNG per story (an area is an id prefix such as `ui-button`). Both serve
`storybook-static/` (building it first if missing) with Playwright and write to `test-results/stories/`, or `--out <folder>`.

### Docs site

Storybook is published as the docs site: <https://mardzy.github.io/tallylift/> (stories, **Docs > Tokens**,
**Docs > Foundations**). `workflows/storybook-pages.yml` builds it once a day and publishes only if `main` moved since
the last publish (the site's `version.json` holds the commit it was built from). It runs daily, not on every merge,
because merges are frequent and a design site a day behind costs nothing. For a one-off, run
`gh workflow run storybook-pages.yml` (or Actions > storybook-pages > Run workflow); a manual run always builds.

Setup, once: Settings > Pages > Source: **GitHub Actions**, and in Settings > Environments > `github-pages` allow
deployments from `main` only. GitHub disables scheduled workflows after 60 days without repo activity; re-enable it with the
**Enable workflow** button on the workflow's Actions page (a manual run does not). The site needs no base-path setting: Storybook's output uses relative paths. To check a build under the
subpath, serve a folder that holds `storybook-static` renamed to `tallylift`.

The design docs live in Storybook: **Docs > Tokens** (every token value, computed from the theme in `src/theme.ts` and
`src/ui/tokens.ts`, light and dark) and **Docs > Foundations** (buttons rules, the component list, shared states).
[`docs/design/flows/foundations.md`](design/flows/foundations.md) keeps the decisions and their reasons.

## Storybook

`pnpm storybook` serves the component stories at http://localhost:6006; `pnpm build-storybook` writes `storybook-static/`.
Every `src/ui` component has a story with autodocs and TSDoc ([Code rule 10](../AGENTS.md#code-rules)); a unit test
fails without one. Stories are exempt from rule 3 (UI text) only.

Stories are documentation and the way agents see and run a component (`pnpm stories:run`, `pnpm stories:shots`, on
demand). Visual regression covers the app's screens only: there are no story baselines.

**Reproduce a bug from a flow story.** (Bugs outside the UI say "none (not a UI bug)".) A bug report's **Flow story** field names the story that shows it (for example
`ui-button--disabled`). Open it in `pnpm storybook` at `?path=/story/<id>`, or run `pnpm stories:run <id>` to see it fail
without a browser. With "none, add one", the fix adds a story that reproduces the bug first, then makes it pass.

**Write a flow story.** A flow story drives the real app (providers, router and screens) on the sample data. It lives in
`Flows/<area>` and starts from `.storybook/flow/` (see `Harness.stories.tsx`):

```tsx
const meta = { title: 'Flows/Train', decorators: flowDecorators, parameters: { ...flowParameters, flow: { route: 'today' } },
  render: () => <></> } satisfies Meta;
const steps: Step[] = [{ name: 'log a set', run: async ({ canvas }) => { /* userEvent, expect from storybook/test */ } }];
export const LogASet: Story = { play: ({ canvasElement }) => replay(canvasElement, steps, 'log a set') };
```

`flowDecorators` seed the browser demo with the bundled sample data (athlete Sam) for every story, freeze the clock at
2026-12-11 09:00 (the same day as the screen screenshots) and open the app at `parameters.flow.route`. `replay` runs all
the steps up to the named one, so each story reproduces its step alone. A story may touch only what is on `main`.

**Screen stories.** Plain per-screen state stories (the direction after the flow stories, epic #226) use one decorator,
`withScreen(options)` from `.storybook/flow/screen.tsx`: the story's own render inside `AppProviders`, on the sample data,
with the clock frozen at 2026-12-11 09:00. Options: `route`, `chat` (mocked Claude), `freshInstall`, `longHistory`, `files` (the data folder's files, for a state that is data). A screen takes `store` as a prop: `WithStore` (`.storybook/flow/withStore.tsx`) hands it to the story's render.

**Chat stories.** The AI coach talks to Claude, so a flow story that uses it gets the e2e tests' mocked Claude: no request
leaves the page. `decorators: flowDecoratorsWith(withChatMock([{ text: 'Logged.' }, { tools: [['log_set', {...}]] }]))`
(from `.storybook/flow/`) answers each request with the next canned reply, streamed like the API streams, and saves a
(fake) key so the coach opens ready; `{ key: false }` leaves it out for the no-key screens. The mock and the reply shape
(`CannedReply`) live in `src/shared/testing/chatMock.ts`, shared with `e2e/chat-mock.ts`; do not copy them.

## Performance check

Two years of made-up training (four sessions a week, eight exercises each, a weekly review: about 520 files) is the size
the app has to stay quick on. `scripts/make-big-sample.ts` makes it, the same every time:

| Command | What |
|---|---|
| `node scripts/make-big-sample.ts <dir>` | Write the folder to `<dir>`, to open on a phone or the desktop app |
| `pnpm e2e --grep @perf` | Time four screens in the browser demo seeded with it, Chromium's CPU slowed 4 times (the last describe of `e2e/train.spec.ts`) |
| `PERF_WEEKS=2 pnpm e2e --grep @perf` | The same timings on a two-week folder: what the data costs, apart from what the app costs |
| `pnpm test test/sync-perf` | The GitHub sync's tree compare on 1,000 files against an in-memory GitHub |

The budgets are in `e2e/perf-budgets.ts` (screens) and at the top of `test/sync-perf.test.ts` (sync). A screen budget is 3 to 5 times
today's quiet measurement (a sync budget is 4 to 10 times, because Node timings are much smaller), because it runs on main and a busy CI runner must not turn it red, so it catches an order-of-magnitude regression, not noise. Lower a budget when a fix
lands; raise one only with the reason in the PR. Each timing is also written to the test's annotations (`perf`), so the HTML
report shows the numbers. The e2e timings run against `pnpm dev`, so a cold start includes Vite compiling modules; the spec
visits every screen once first to warm that up. They use the browser demo's in-memory files, not the phone's file system: a
phone number needs the app on the phone, from the smoke checklist.

## Not yet built

Gym profiles.

## Dependabot

`.github/dependabot.yml` opens at most one grouped PR (minor and patch) per week for npm and one for GitHub Actions,
and a separate PR for each major version. The exception is the `storybook` group (`storybook` and `@storybook/*`, every update type, major too), which keeps the Storybook packages in one PR. npm updates wait 7 days after release, matching `minimumReleaseAge` (the Actions cooldown is the same number but nothing else enforces it). Security updates skip the cooldown and the open-PR limit. The PRs are
labelled `dependencies`, never `agent`, and change `package.json` and the lockfile (`pnpm-lock.yaml` is not in `PROTECTED`; Paul may add it), so `agent-guard`
lists the protected files it does catch and Paul merges them.

Threads may steer a **Dependabot-authored** PR by posting a comment on it (`gh api
repos/Mardzy/tallylift/issues/<n>/comments -f body='@dependabot rebase'`). Dependabot reacts with a thumbs-up and may
take a few minutes. Our PRs are grouped, so use the grouped forms of the ignore commands (the `this ...` forms are for
ungrouped PRs, such as a major bump). Say why in the PR before ignoring anything.

| Comment | Use when | Who |
|---|---|---|
| `@dependabot rebase` | The PR is behind `main` or has a conflict | Any thread |
| `@dependabot recreate` | Rebase fails or the PR was edited; rebuilds it and drops manual commits | Any thread |
| `@dependabot show <dep> ignore conditions` | Check what is ignored before ignoring or unignoring | Any thread |
| `@dependabot ignore <dep>` | Never update this dependency again | Any thread, after Paul agrees |
| `@dependabot ignore <dep> major version` / `minor version` / `patch version` | Skip that version line | Any thread, after Paul agrees |
| `@dependabot ignore this dependency` / `this major version` / `this minor version` / `this patch version` | Same, on an ungrouped PR | Any thread, after Paul agrees |
| `@dependabot unignore <dep>`, `unignore <dep> [< 1.9, > 1.8.0]`, `unignore *` | Undo an ignore (see GitHub's docs for the effect on the PR) | Any thread, after Paul agrees |
| Close or reopen the PR (the GitHub API, not a comment) | Not wanted, or wanted after all. Check the ignore conditions afterwards | Any thread; Paul for a PR he asked for |

Dependabot no longer supports `@dependabot merge`, `squash and merge`, `cancel merge` or `reopen` comments. Merging is
the normal squash merge: Paul merges every Dependabot PR, because each touches `package.json` or the lockfile (`package.json` is protected, the lockfile is not) or a
workflow (protected `.github/workflows/`; see [dispatch.md](../.claude/loop/dispatch.md)). Threads never merge them, whatever a comment says, unless Paul says so in his own words.

These commands work only on PRs Dependabot opened. They do nothing on our own agent branches: for those, merge `main`
into the branch. Don't push commits to a Dependabot branch (it stops rebasing it); fix breakage in a separate PR.

## Learn more

| Doc | What it covers |
|---|---|
| [agent.md](agent.md) | The AI coach: tools and tiers, guards, Undo, what leaves the device, how to add a tool |
| [data-format.md](data-format.md) | The data folder, its files, and how it matches the coach plugin |
| [../src/README.md](../src/README.md) | Screens, routes and which silo owns each file |
| [../lib/README.md](../lib/README.md) | Parsers, store and plan engine; how `lib/` relates to `coach-ui/lib` |
| [../test/README.md](../test/README.md) | Unit tests |
| [../e2e/README.md](../e2e/README.md) | End-to-end and visual tests, updating screenshots |
| [../src-tauri/README.md](../src-tauri/README.md) | Desktop and Android: run, troubleshoot, known risks |
| [ci.md](ci.md) | CI checks, the command to run each locally, updating screenshots, branch protection |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Silos, issues, branches and what "done" means |
| [install.md](install.md) | Install and update on Android: APK, Obtainium, what survives an update |
| [releasing.md](releasing.md) | The one app version, `pnpm version:set`, the alpha version rule and Android `versionCode` |
