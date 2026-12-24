# homebrew-tallylift

Homebrew tap for [TallyLift](https://github.com/Mardzy/tallylift), a training log app.

```sh
brew install --cask mardzy/tallylift/tallylift   # install
brew upgrade --cask tallylift                    # update
brew uninstall --cask tallylift                  # remove (add --zap to also delete app settings)
```

The cask installs the universal dmg from the GitHub Release named by the cask's `version`. The app is ad-hoc signed, not notarized, so the cask
removes the quarantine flag after copying it to Applications; that is why `brew install` opens it without a Gatekeeper
warning. Your training data folder is never touched. `version` and `sha256` are updated after each stable release.
