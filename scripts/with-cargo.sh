#!/bin/sh
# Run a command with a safe Cargo setup. If ~/.cargo/config.toml redirects crates.io to a private
# mirror (company setups), use a separate CARGO_HOME for this project so the mirror is not used.
# Your global config is never touched. Opt out with TALLYLIFT_USE_GLOBAL_CARGO=1.
home="${CARGO_HOME:-$HOME/.cargo}"
for cfg in "$home/config.toml" "$home/config"; do
  if [ -z "$TALLYLIFT_USE_GLOBAL_CARGO" ] && [ -f "$cfg" ] && grep -qE 'replace-with|^\[source' "$cfg"; then
    export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.rustup}"
    export CARGO_HOME="${XDG_CACHE_HOME:-$HOME/.cache}/tallylift/cargo"
    mkdir -p "$CARGO_HOME"
    echo "tallylift: $cfg redirects crates.io to a mirror; using CARGO_HOME=$CARGO_HOME for this run (global config untouched)." >&2
    break
  fi
done
exec "$@"
