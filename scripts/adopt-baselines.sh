#!/usr/bin/env bash
# Adopt the baselines the "update screenshots" workflow made, under your own identity.
#
# The workflow pushes them to the scratch branch screenshots/<branch> (a github-actions[bot] commit on the PR's own
# branch would leave its runs at "action required"). This copies that commit's PNGs onto the checked-out PR branch as a
# normal commit of yours, pushes it (which starts the normal runs) and deletes the scratch branch.
#
# Usage, on the PR's branch with a clean tree: scripts/adopt-baselines.sh <branch>
set -euo pipefail

branch="${1:-}"
dir=e2e/visual/__screenshots__
scratch="screenshots/$branch"

if [ -z "$branch" ]; then echo "Pass the PR's branch name: scripts/adopt-baselines.sh <branch>" >&2; exit 1; fi
if [ "$(git rev-parse --abbrev-ref HEAD)" != "$branch" ]; then
  echo "Check out $branch first (you are on $(git rev-parse --abbrev-ref HEAD))." >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then echo "Commit or stash your changes first." >&2; exit 1; fi
git fetch -q origin "$scratch" || { echo "No $scratch on origin: run the update screenshots workflow first." >&2; exit 1; }
made=$(git rev-parse FETCH_HEAD)

case "$(git log -1 --format=%s "$made")" in
  "Update visual baselines:"*) ;;
  *) echo "$scratch is not a baselines branch; not adopting it." >&2; exit 1 ;;
esac

# The workflow refuses to make baselines from a stale commit; here, refuse if the branch changed since.
if ! git merge-base --is-ancestor "$made^" HEAD; then
  echo "$branch does not contain the commit the baselines were made from. Run the workflow again." >&2
  exit 1
fi
if [ -n "$(git diff --name-only "$made^" HEAD -- . ":!$dir")" ]; then
  echo "$branch changed since the baselines were made. Run the workflow again." >&2
  exit 1
fi

# Only PNG files under the baselines folder, nothing else (no scripts, no links).
if [ -n "$(git diff --name-only "$made^" "$made" | grep -v -E "^$dir/.*\.png$" || true)" ] \
  || git diff --raw "$made^" "$made" | awk '$1 ~ /^:(12|16)/ || $2 ~ /^(12|16)/ {bad=1} END {exit !bad}'; then
  echo "$scratch changes something other than PNG baselines; not adopting it." >&2
  exit 1
fi

if git diff --quiet HEAD "$made" -- "$dir"; then
  # A commit of ours that an earlier push failed to send is not "nothing to adopt": send it.
  if [ -n "$(git log "origin/$branch..HEAD" --format=%H -1 2> /dev/null)" ]; then
    git push -q origin "$branch"
    git push -q origin --delete "$scratch" || true
    echo "The baselines were already committed here; pushed them."
  else
    echo "Nothing to adopt: the baselines already match."
  fi
  exit 0
fi
git diff --binary "$made^" "$made" -- "$dir" | git apply --index
git commit -q -m "$(git log -1 --format=%B "$made")"
git push -q origin "$branch"
git push -q origin --delete "$scratch" || true
echo "Adopted the baselines on $branch and pushed; the normal runs start now."
