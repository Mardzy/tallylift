# End-to-end and visual tests

Both run the real UI in Chromium (touch) against the browser demo's sample data (athlete "sam", planned day
2026-12-11), and CI runs both on every push and pull request. The first time, install the browser:
`pnpm exec playwright install chromium`.

| Command | What |
|---|---|
| `pnpm e2e` | Behaviour: every spec below, at 390 px wide (some tests switch to 360 px) |
| `pnpm e2e --grep @train` | One silo only |
| `pnpm visual` | Looks: screenshots compared with the baselines in `visual/__screenshots__/`, at every size |
| `pnpm visual --grep @train` | One silo's screenshots |
| `pnpm build-storybook && pnpm visual:stories` | Only the Storybook stories' screenshots ([below](#story-screenshots)) |
| `pnpm exec playwright test --project=visual-tablet` | One size's screenshots (sizes below) |

Specs assert behaviour, accessibility minimums (touch targets of at least 48 px, no sideways scroll) and relative
order (left-handed mode mirrors A and B), never looks: colours, fonts, sizes and gaps belong to `pnpm visual` and the
theme's token tests in `src/theme.test.ts`.

Specs find elements by role and visible text, written out literally. Don't import a feature's `strings.ts` into a spec:
the literal text is what catches an unintended wording change.

## Specs by silo

| Spec | Tag | Silo |
|---|---|---|
| `train.spec.ts` | `@train` | 3 Train: log a workout |
| `results.spec.ts` | `@results` | 4 Results and past days |
| `library.spec.ts` | `@library` | 5 Exercise library |
| `splits.spec.ts` | `@splits` | 5 Splits and rotation |
| `first-run.spec.ts` | `@first-run` | 5 First run and wizard |
| `profile.spec.ts` | `@profile` | 6 Profile, settings and units |
| `shell.spec.ts` | `@shell` | 7 App shell and navigation |
| `github-sync.spec.ts` | `@github-sync` | GitHub sync (#16), against a fake GitHub API via `page.route` |
| `chat.spec.ts` | `@chat` | The AI coach (#117): settings (#127), sheet and side panel (#168) and conversation (#174), against a mocked `api.anthropic.com`: `page.route` for the key check, `chat-mock.ts` (canned streamed replies and tool calls; replaces `fetch` so a reply can stall for Stop) for the chat |
| `smoke.spec.ts` | `@smoke` | Not a silo: one fast test of the core journey (open the demo, log a set, reload), run by the `smoke` CI job on every PR |

`helpers.ts` holds the shared locators and `appHooks()`: each test starts on the sample data, and any console error fails it.

Together they cover: opening the session with prefilled targets and number keypads, logging sets and staying on the
exercise, switching between exercises in any order, editing and deleting a set, bad input, marking done and
reopening, steppers, and persistence (data, tab and selected exercise) across a reload.

## Visual regression

`visual/screens.visual.ts` takes one screenshot per screen, in **light** and in **dark + left-handed**, at every form
factor in `visual/sizes.ts`. Each size is its own Playwright project (`visual-<size>`) with its baselines in
`visual/__screenshots__/<size>/`:

| Size | Viewport | Screens |
|---|---|---|
| `phone` | 360 × 740 | every screen and state (62 images) |
| `phone-landscape` | 740 × 360 | key screens (36 images) |
| `tablet` | 820 × 1180 | key screens |
| `tablet-landscape` | 1180 × 820 | key screens |
| `laptop` | 1280 × 800 | key screens |
| `desktop` | 1440 × 900 | key screens |
| `wide` | 1920 × 1080 | key screens |

The **key screens** are tagged `@key` (`key: true` in the spec): one of each layout and sheet style, so a restyle
can't break a wide layout unseen. States that only differ inside one card (a logged set, a wizard step) stay at
phone size. To cover a screen at every size, mark it `key: true`; to add a size, add it to `visual/sizes.ts` and to
the `visual` job's matrix in `check.yml` (`test/visual-sizes.test.ts` checks the two match).

The clock is frozen at 2026-12-11 09:00, fonts are bundled, animations and the caret are off, and each screen opens
scrolled to its top. Long pages grow the window to their full height, so the bottom bar stays at the bottom. A pixel
counts as different once its colour moves past a `threshold` of 0.02 (Playwright's default of 0.2 let a whole theme
shift through, #135), and a screen may differ from its baseline by at most 0.1% of its pixels.

**Baselines are made on Linux in the `mcr.microsoft.com/playwright:v1.66.0-noble` image**, the same image the `visual`
CI job compares in. Fonts render slightly differently on a Mac, so don't commit baselines made on one.

**Baselines change only through the `update screenshots` workflow.** In CI a missing baseline fails the test instead
of being written. To accept an intended change on a PR:

- add the **update-screenshots** label: every screen at every size; or
- run **Actions > update screenshots > Run workflow** on the PR's branch, optionally narrowed to some `sizes`
  (`tablet laptop`) and `screens` (a `--grep`, such as `@train`). Tick `fresh` to remake a size's folder from
  scratch, which also drops the baselines of screens that no longer exist.

Each size is made in its own job and compared once more. The images go in one commit to the scratch branch
`screenshots/<branch>`, which the PR's thread adopts with `scripts/adopt-baselines.sh <branch>` as its own commit (the
label is removed again; see [Updating screenshots](../.github/README.md#updating-screenshots)). Only images that differ are rewritten, so the PR diff shows exactly the screens that
changed; review them there. The `visual (<size>)` CI job runs one size each, in parallel; when one fails, its
`visual-report-<size>` artifact has the expected, actual and diff image for each screen, and its run summary says how
to accept the change.

For a restyle that changes many screens at once (#47), add the label once the PR's visuals are final, review the
images per size in the diff, and add it again after any later visual fix.

Locally, `pnpm visual:update` regenerates baselines for a quick look, but CI's copy is the one to commit.

## Story screenshots

`visual/stories.visual.ts` screenshots the Storybook stories, so the docs, review and visual regression use one source.
It reads `storybook-static/index.json` (made by `pnpm build-storybook`; the config serves it on port 6006) and shoots
every story tagged `visual` in light and in dark + left-handed, once its `play` function has finished, with the pointer
parked and fonts ready. Without a build, `pnpm visual` skips the stories locally and CI fails.

- **Tags.** `visual` is on every story by default (`.storybook/preview.tsx`). A story opts out with `tags: ['!visual']`.
- **Sizes.** A story is shot at phone and laptop. `parameters: { visual: { sizes: 'all' } }` shoots it at every size in
  `visual/sizes.ts`.
- **Names.** The story id is the screenshot name, in `__screenshots__/<size>/stories/<id>-<mode>.png`: renaming a story
  renames its baseline. Baselines come from the `update screenshots` workflow, which builds Storybook first, in the same
  run as the screens'. To remake only some, run the workflow with `screens` (a `--grep`) set to `story ui-sheet`.
- **No test runner.** We don't use `@storybook/test-runner` or Vitest browser mode: Playwright already runs and
  baselines our screenshots.

## What these tests can't cover

The Tauri shell: the real folder picker, the fs plugin and its scope, Android WebView quirks (safe areas, keyboard,
back button), app-private storage and the APK. Those need a device pass: log a set, close and reopen the app, and
check the file with `adb run-as` (see [src-tauri/README.md](../src-tauri/README.md#run-on-an-android-phone)).
