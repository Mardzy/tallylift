cask "tallylift" do
  # `version` and `sha256` are rewritten by the release workflow (#520).
  version "0.1.0"
  sha256 "0000000000000000000000000000000000000000000000000000000000000000" # placeholder until the first release with a dmg

  url "https://github.com/Mardzy/tallylift/releases/download/v#{version}/TallyLift-#{version}-universal.dmg",
      verified: "github.com/Mardzy/tallylift/"
  name "TallyLift"
  desc "Training log that reads and writes your own markdown data folder"
  homepage "https://github.com/Mardzy/tallylift"

  # Every release before 1.0.0 is marked Pre-release on GitHub, which Homebrew's default :github_latest would never see.
  # Take any published (not draft) release whose tag is a plain version; a -beta.N testing build is skipped.
  livecheck do
    url :url
    regex(/^v?(\d+(?:\.\d+)+)$/i)
    strategy :github_releases do |json, regex|
      json.map do |release|
        next if release["draft"]

        match = release["tag_name"]&.match(regex)
        match[1] if match
      end
    end
  end

  depends_on macos: :big_sur # keep equal to bundle.macOS.minimumSystemVersion (11.0)

  app "TallyLift.app"

  # The Mac build is ad-hoc signed and not notarized (no Apple Developer ID, #515), so Gatekeeper would block the
  # app Homebrew downloaded. Removing the quarantine flag is what makes `brew install` open without a warning.
  postflight do
    system_command "/usr/bin/xattr",
                   args: ["-dr", "com.apple.quarantine", "#{appdir}/TallyLift.app"]
  end

  # Only the app's own files. The training data folder is the user's and is never removed.
  zap trash: [
    "~/Library/Application Support/app.tallylift",
    "~/Library/Caches/app.tallylift",
    "~/Library/Preferences/app.tallylift.plist",
    "~/Library/Saved Application State/app.tallylift.savedState",
    "~/Library/WebKit/app.tallylift",
  ]
end
