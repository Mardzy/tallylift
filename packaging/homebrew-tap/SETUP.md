# Paul's steps (this file is not part of the tap; do not copy it)

The files here are the contents of the repository `Mardzy/homebrew-tallylift` ([#519](https://github.com/Mardzy/tallylift/issues/519)).
Nothing here is published until you create that repository.

1. GitHub > New repository > owner `Mardzy`, name `homebrew-tallylift` (the name must start with `homebrew-`), **Public**,
   no template files.
2. Copy this folder's `Casks/`, `README.md` and `.github/` into it, commit and push to `main`:
   ```sh
   git clone https://github.com/Mardzy/homebrew-tallylift && cd homebrew-tallylift
   cp -R <tallylift>/packaging/homebrew-tap/{Casks,README.md,.github} .
   git add . && git commit -m "Add TallyLift cask" && git push
   ```
3. Optional: Settings > Branches, require the `audit` check on `main`.
4. After a release with a dmg exists, set `version` and `sha256` in `Casks/tallylift.rb`
   (`shasum -a 256 TallyLift-<version>-universal.dmg`, or read the release's `.sha256` file), push, then on a Mac:
   ```sh
   brew install --cask mardzy/tallylift/tallylift
   open -a TallyLift          # must open with no Gatekeeper warning
   brew uninstall --cask tallylift
   ```
5. For #520 (automatic bumps): a fine-grained token limited to `homebrew-tallylift`, Contents: write, stored as secret
   `HOMEBREW_TAP_TOKEN` in the `release` environment of `tallylift`.

If `brew audit` or `brew style` complains in step 2's first CI run, send the log back here: they could not be run from
the container that drafted these files (no Homebrew there), only checked with `ruby -c`.
