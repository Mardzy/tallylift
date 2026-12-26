# Change files

One small file per change, the same idea and shape as Fluent UI's [beachball change files](https://github.com/microsoft/fluentui/tree/master/change).
They become the changelog of the next release ([docs/releasing.md](../docs/releasing.md#change-files-and-the-changelog)).

Every PR that changes code, CI or docs adds one, and CI's `change file` step fails without it. A PR that changes only
tests (`test/` and `e2e/` apart from their markdown, `*.test.ts(x)` under `src/` and `lib/`) or screenshots needs none, and
neither do the release PR and Dependabot's PRs. A revert that deletes the change file it undoes passes; if that file was
already released, add one that says what users lose.
When nothing reaches the people using the app, the `type` is `none`.

Make one with your PR:

```sh
pnpm run change --type patch --message "fix: Stopped the rest timer jumping when the screen turns off"
```

It writes `change/tallylift-<uuid>.json` (a fresh name, so two PRs never collide):

```json
{
  "type": "patch",
  "comment": "fix: Stopped the rest timer jumping when the screen turns off",
  "packageName": "tallylift"
}
```

- `type`: `patch` for a fix, `minor` for something new, `major` for a change that breaks what people had (rare), `none` for a change nobody using the app sees (tests, CI, refactors, docs): it is not in the changelog.
- `comment` starts with a [Conventional Commits](https://www.conventionalcommits.org) type, as in Fluent UI: `feat:` (New), `fix:` (Fixes), `perf:` (Faster); `refactor`, `docs`, `style`, `test`, `build`, `ci`, `chore` and `revert` go under Other changes, and are normally `none`.  The shape is always `type: sentence`, with no scope.
- Write the rest for the person using the app, not for developers: what they can now do or what stopped going wrong. No PR numbers or file names. At most 200 characters.
- Branches use the same types, `<type>/<issue>-<description>` ([CONTRIBUTING.md](../CONTRIBUTING.md#branch-names)).

`pnpm changes:check` validates every file. The release PR deletes the files it uses.
