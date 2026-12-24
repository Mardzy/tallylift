#!/usr/bin/env bash
# Launch check for a desktop build: start the program, keep it running for a few seconds, fail if it exits early.
# A crash at startup (missing library, a Rust panic in setup, no WebView) shows up as an early exit. It cannot see a
# blank window: that is for the manual desktop smoke checklist (docs/native/desktop-smoke.md).
#
#   scripts/desktop-launch-check.sh <program> [seconds]
#
# Linux has no display on a CI runner: run it as `xvfb-run -a scripts/desktop-launch-check.sh <program>`.
# Windows runs it from Git Bash. The program's own output goes to the job log.
set -uo pipefail

program="${1:?usage: desktop-launch-check.sh <program> [seconds]}"
seconds="${2:-15}"
[ -f "$program" ] || { echo "::error title=Launch check::No program at $program"; exit 1; }

log="$(mktemp)"
"$program" >"$log" 2>&1 &
pid=$!

for _ in $(seq 1 "$seconds"); do
  sleep 1
  if ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid"
    code=$?
    echo "::error title=Launch check::$program exited with code $code before ${seconds}s"
    cat "$log"
    exit 1
  fi
done

kill "$pid" 2>/dev/null || true
wait "$pid" 2>/dev/null || true
echo "$program was still running after ${seconds}s."
echo "--- its output ---"
cat "$log"
