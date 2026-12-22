# More and GitHub sync: behaviour decisions

Feature spec for More and GitHub sync (#55, #85, #91), part of the restyle spec ([README.md](README.md)); the shared rules there apply.

## More and GitHub sync as screens

**Both become full screens** (`#/more`, `#/more/sync`). Reason: a popup can't be deep linked or shown in a sidebar, and
sync's conflict choices need room. The sync screen keeps exactly today's states and actions from the old `SyncCard.tsx` and
[docs/github-sync.md](../../github-sync.md): synced, waiting, syncing, unreachable, conflict (Keep mine or Keep
GitHub's), set-aside copies (Put back or Delete), Disconnect (confirm, then Welcome). Connecting stays a welcome-screen
step. Reason: changing the data source mid-use is a separate feature.
