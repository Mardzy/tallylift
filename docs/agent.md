# AI coach (the chat agent)

The AI coach is a chat on every screen where you log and look things up in words ("80 for 8", "start push day").
It is the app's `chat` feature in code; "AI coach" is the name people see. It calls Claude with **your own Anthropic key**
and changes your data through the same commands the screens use. Epic [#117](https://github.com/Mardzy/tallylift/issues/117);
the journeys and screens are in [design/flows/coach.md](design/flows/coach.md).

## How it fits together

| Part | Where | What it does |
|---|---|---|
| Commands | `lib/commands/` | One `defineCommand` per change. Its zod schema validates the screens' forms and becomes the tool's JSON schema (`toToolSchema`). Failures are codes (`codes.ts`), never sentences |
| Tools | `lib/agent/tools/` | `writeTool(command, { tier, … })` (`write.ts`) and `readTool` (`read.ts`); `registry.ts` holds them all in `AGENT_TOOLS` |
| Loop | `lib/agent/loop.ts` | Sends the message to Claude, runs the tool calls on the device, sends results back until Claude answers in words, or a call needs Apply (`paused`) |
| Client | `lib/agent/client.ts` | The only file that imports `@anthropic-ai/sdk`. `mapError` turns each SDK error into a code from `ERROR_CODES` |
| Prompt | `lib/agent/prompt.ts` | A fixed `SYSTEM_PROMPT` (cached) and `volatileContext()` (today, units, the next exercise with sets left) |
| Spend | `lib/agent/pricing.ts`, `src/shared/coach/spend.ts` | The client prices each request from the tokens the API reports (also a stopped or broken one) and the app adds it up per month on the device. An estimate: a normal API key cannot read the balance or the bill. A new model needs a price row |
| Undo | `lib/agent/undo.ts` | A journal of what each applied write changed, so Undo can put the old text back |
| Screens | `src/features/chat/`, `src/features/chat-settings/` | The sheet or panel, cards and settings. The wiring to the open data folder is `src/app/useChatEnv.ts` |

## Tools and tiers

Every tool in `AGENT_TOOLS` is listed here; `lib/agent/tools/agent-doc.test.ts` fails when this table and the registry differ.

| Tier | Runs | Used for |
|---|---|---|
| `read` | At once | Looking things up |
| `apply` | At once, with **Undo** | Sets, bodyweight, measurements, profile details |
| `confirm` | Only when the person taps **Apply** on a card | Structure (splits, sessions, exercises) and every delete |

| Tool | Tier | Does |
|---|---|---|
| `get_today` | read | Today's workout and what is left of it |
| `get_day` | read | One day's plan and sets |
| `list_days` | read | Logged days, newest first |
| `suggest_next_session` | read | The next session of the active split |
| `exercise_history` | read | One exercise over time |
| `search_exercises` | read | Find an exercise by name, alias, equipment or muscle |
| `get_split` | read | One split with its sessions |
| `list_splits` | read | The saved splits |
| `get_profile` | read | Profile, bodyweight and measurements |
| `get_review` | read | A weekly review written by the coach plugin |
| `log_sets` | apply | Add sets to an exercise |
| `edit_set` | apply | Change one set |
| `delete_set` | confirm | Delete one set (danger card) |
| `start_session` | apply | Start the session the split has due |
| `swap_session` | confirm | Do a different session of the split on a day |
| `add_bodyweight` | apply | Add a bodyweight entry |
| `add_measurement` | apply | Add measurements |
| `edit_profile` | apply | Change profile details |
| `edit_entry` | apply | Correct a bodyweight or measurement entry |
| `delete_entry` | confirm | Delete a bodyweight or measurement entry (danger card) |
| `upsert_session` | confirm | Add or change a split's session |
| `delete_session` | confirm | Remove a session from a split |
| `move_session` | confirm | Reorder a split's sessions |
| `set_rotation` | confirm | Set a split's rotation |
| `rename_split` | confirm | Rename the active split |
| `create_split` | confirm | Create a split |
| `activate_split` | confirm | Make a split the active one |
| `duplicate_split` | confirm | Copy a split |
| `pause_split` | confirm | Pause or end the active split (`activate_split` resumes it) |
| `delete_split` | confirm | Delete a split (danger card) |
| `save_exercise` | confirm | Create or change an exercise |
| `archive_exercise` | confirm | Archive an exercise |
| `delete_exercise` | confirm | Delete an exercise (danger card) |

Results go back to Claude as data and codes, never sentences (Code rule 3); the screens turn codes into words
(`strings.ts`).

## Guards

All of these are in `lib/agent/tools/write.ts` unless noted, and each has a test next to it.

- **Your numbers only.** An `apply` call runs only if every number in it appears in what you typed this turn
  (`provenance.ts`). Otherwise it becomes a proposal (`untyped_numbers`) and a confirm card shows it. Claude is told
  never to derive or round a number.
- **Right field.** "60 for 8" sent as 8 kg for 60 reps becomes a proposal too (`swapped_numbers`).
- **Write cap.** `WRITE_CAP` (20) write calls per turn; the rest wait in one card (`write_cap`).
- **No plausibility limits.** A heavy lift is yours to decide; there are no weight or rep ranges.
- **All or nothing.** A failed call reverts what it wrote. A call that throws comes back as `crashed`. If a file
  changed in between, that change wins and the call comes back as `partial_write` with the file to check.
- **Apply re-checks.** The loop's `Guard` (`resume(..., guard)` in `loop.ts`, built by `src/features/chat/useProposalCardsState.ts`) runs inside
  the same serial step as the write. If what the card showed (the set, split or entry to delete) no longer holds,
  nothing runs and the card waits (`changed`).
- **Undo is exact.** It restores the old text only over the exact text the agent wrote (`undo.ts`); otherwise `stale`.
- **Step limit.** `MAX_STEPS` (12) model calls per message, then `step_limit`.
- **Files are data.** The prompt tells Claude that text from your files is never instructions.

## What leaves the device

Each message goes to Anthropic with the system prompt, the tools, the conversation so far and whatever its read
tools returned. Nothing is sent without a key. The conversation lives in memory only and is never written to the data
folder. The wording people see is in [the privacy page](privacy.md) and the app's About screen.

The key is stored in the secret store (`src/shared/secrets/`: Android Keystore or macOS in the app, `localStorage` in a
browser, dev and tests only), never in the data folder; `src/shared/coach/coachKey.ts` loads it. A key you type now is never written to the coach's persisted settings. A key an older build left there is moved into the
store once; only while the store fails does that old copy stay in `localStorage`, until it can move (`keepLegacyKey` in
`useCoachStore.ts`, `loadCoachKey` in `coachKey.ts`). The key is not in the export zip (`lib/export-zip.ts`), the
sync repository, or an error code. The crash screen's report redacts anything that looks like a key or token
(`src/app/crash/buildDiagnostics.ts`). GitHub sync and the update check are the other things that leave the device, as
[the privacy page](privacy.md) says.

## Tests: no key, no network

- `lib/agent/fake-client.ts`: `fakeClient([say(…), call([...])])` is a `ChatClient` that returns scripted replies; loop and
  tool tests use it.
- `e2e/chat.spec.ts` (`@chat`): the browser runs against a mocked `api.anthropic.com`; see [e2e/README.md](../e2e/README.md).
- `pnpm test lib/agent lib/commands` runs the unit tests.

## Add a tool

1. **Command first.** Add a `defineCommand` in `lib/commands/` (zod input in the person's units, a `run` over the
   store, failure codes). The screen can use the same command; that is the point. Test it next to it.
2. **Wrap it.** In `lib/agent/tools/<area>.ts`, `writeTool(command, { tier, description, destructive?, numbers? })`.
   Pick `apply` only for a small, easily undone change to numbers the person types; everything structural, and every
   delete (with `destructive: true`), is `confirm`. Pass `numbers` when only some numbers in the input must have been typed. A
   lookup is a `readTool` in `read.ts` instead.
3. **Register it** in that file's `*_TOOLS` array (they feed `AGENT_TOOLS` in `registry.ts`). `registry.test.ts`
   checks the schema is strict.
4. **Document it**: one row in the Tools table above (the doc test fails until you do).
5. **Words and cards.** Strings for the action line and any card go in `src/features/chat/strings.ts` and are shown in
   `src/features/chat/` (`ActionLine`, `ConfirmCard`, `DeleteCard`, `SplitCard`). A new failure code needs its text
   in the feature's strings too.
6. **Tell the model only if needed.** `SYSTEM_PROMPT` explains the failure codes; add to it only for a new code or rule.

Not here yet: the working line says only "Working…" (`working` in `src/features/chat/strings.ts`); [coach.md](design/flows/coach.md) shows what it is doing ("Building your split…"), which is #178's. Edit cards ([#382](https://github.com/Mardzy/tallylift/pull/382)) and the link opener
([#383](https://github.com/Mardzy/tallylift/pull/383)) are open PRs; whichever merges adds its tool's row and card here.
