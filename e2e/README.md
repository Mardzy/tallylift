# End-to-end and visual tests

Both run the real UI in Chromium (touch) against the browser demo's sample data (athlete "sam", planned day
2026-12-11), and CI runs both on every push and pull request. The first time, install the browser:
`pnpm exec playwright install chromium`.

| Command | What |
|---|---|
| `pnpm e2e` | Behaviour: every spec below, at 390 px wide (some tests switch to 360 px) |
| `pnpm e2e --grep @train` | One silo only |
| `pnpm visual` | Looks: screenshots compared with the baselines in `visual/__screenshots__/` |
| `pnpm visual --grep @train` | One silo's screenshots |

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
| `smoke.spec.ts` | `@smoke` | Not a silo: one fast test of the core journey (open the demo, log a set, reload), run by the `smoke` CI job on every PR |

`helpers.ts` holds the shared locators and `appHooks()`: each test starts on the sample data, and any console error fails it.

Together they cover: opening the session with prefilled targets and number keypads, logging sets and staying on the
exercise, switching between exercises in any order, editing and deleting a set, bad input, marking done and
reopening, steppers, and persistence (data, tab and selected exercise) across a reload.

## Visual regression

`visual/screens.visual.ts` takes one screenshot per screen at 360 × 740, in **light** and in **dark + left-handed**
(58 images). The clock is frozen at 2026-12-11 09:00, fonts are bundled, animations and the caret are off. Long pages
grow the window to their full height, so the bottom bar stays at the bottom. A screen may differ from its baseline by
at most 0.1% of its pixels.

**Baselines are made on Linux in the `mcr.microsoft.com/playwright:v1.63.0-noble` image**, the same image the `visual`
CI job compares in. Fonts render slightly differently on a Mac, so don't commit baselines made on one.

To accept an intended change: run **Actions > update screenshots > Run workflow** on the PR's branch, or add the
**update-screenshots** label to the PR. The workflow regenerates every baseline in that image and commits them to the
PR branch (and removes the label). The new images then show up in the PR's diff,
so you review the change there. When the `visual` job fails, its `visual-report` artifact has the expected, actual
and diff image for each screen.

Locally, `pnpm visual:update` regenerates baselines for a quick look, but CI's copy is the one to commit.

## What these tests can't cover

The Tauri shell: the real folder picker, the fs plugin and its scope, Android WebView quirks (safe areas, keyboard,
back button), app-private storage and the APK. Those need a device pass: log a set, close and reopen the app, and
check the file with `adb run-as` (see [src-tauri/README.md](../src-tauri/README.md#run-on-an-android-phone)).
