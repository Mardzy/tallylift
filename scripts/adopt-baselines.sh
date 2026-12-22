#!/usr/bin/env bash
# Adopt the baselines the "update screenshots" workflow made, under your own identity.
#
# The workflow pushes them to the scratch branch screenshots/<branch> (a github-actions[bot] commit on the PR's own
# branch would leave its runs at "action required"). This copies that commit's images onto the checked-out PR branch
# as a normal commit of yours; push it as usual and the normal runs start.
#
# Usage, on the PR's branch with a clean tree: scripts/adopt-baselines.sh [branch]   (default: the current branch)
set -euo pipefail

branch="${1:-$(git rev-parse --abbrev-ref HEAD)}"
dir=e2e/visual/__screenshots__
scratch="screenshots/$branch"

if [ -n "$(git status --porcelain)" ]; then echo "Commit or stash your changes first." >&2; exit 1; fi
git fetch -q origin "$scratch" || { echo "No $scratch on origin: run the update screenshots workflow first." >&2; exit 1; }
made=$(git rev-parse FETCH_HEAD)

# The workflow refuses to make baselines from a stale commit; here, refuse if the branch changed since.
if ! git merge-base --is-ancestor "$made^" HEAD; then
  echo "$branch does not contain the commit the baselines were made from. Run the workflow again." >&2
  exit 1
fi
if [ -n "$(git diff --name-only "$made^" HEAD -- . ":!$dir")" ]; then
  echo "$branch changed since the baselines were made. Run the workflow again." >&2
  exit 1
fi

git diff --binary "$made^" "$made" -- "$dir" | git apply --index
if git diff --cached --quiet; then echo "Nothing to adopt: the baselines already match."; exit 0; fi
git commit -q -m "$(git log -1 --format=%B "$made")"
echo "Committed the baselines to $branch. Now: git push, then git push origin --delete $scratch"
