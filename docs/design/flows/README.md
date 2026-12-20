# Restyle spec: journeys, navigation, tokens and components

The design decisions for epic [#47](https://github.com/Mardzy/tallylift/issues/47) and its flow issues #48 to #56 and #118 (AI coach), and
the architecture calls from [#57](https://github.com/Mardzy/tallylift/issues/57) that the restyle depends on. **This file
is the spec**: the restyle issues and the agents working them build from it. Each decision has a one-line reason.
Paul delegated these calls on 2026-12-18; any of them can be revisited by a PR to this file.

The clickable prototype that led here is the [preview page](https://claude.ai/artifact/G5rnNHDWES4jhCtt6fhBdU). It is
not part of this repo and it is not the spec: where the two differ, this file wins. All data in it is fake.

## How the restyle lands

The restyle and the Fluent cleanup ([#41](https://github.com/Mardzy/tallylift/issues/41)) are **one piece of work**:
each feature is rebuilt once in `src/features/<name>/`, to the Code rules and in the look below, and the same PR deletes
the legacy files it replaces. Paul decided this on 2026-12-19 so no screen is cleaned up in today's look and then
repainted. The ordered issues, their dependencies and the PR estimate are in #41.

| Step | Issues | What changes | Depends on |
|---|---|---|---|
| Foundation | #82 theme, #83 and #84 `src/ui/`, #101 app foundation, #102 plan error codes | The theme for every screen at once; the component library; providers, TanStack Query and route modules with a `parent` for Back | nothing (#84 after #83) |
| Shared editor | #103 | Session, slot and rotation editors, built once for first run and Splits | #84, #102 |
| Navigation shell | #85 | Bar, rail and sidebar, the More screen, About, route moves; `Shell.tsx` is rebuilt, not restyled | #101, #82, #84 |
| One PR per feature | #86, #87, #88, #89, then #90, #104, #105, #106, #91 | The feature rebuilt in the new layout, with the behaviour decisions below | the foundation; first run and Splits also #103; Settings and sync also #85 |
| Close-out | #107 | The last shared legacy files go, the rest is formatted | everything above |

- **Refactor and restyle share a PR.** Regressions stay visible without a pixel-for-pixel refactor first: text stays
  word for word except where this spec changes it, the e2e specs find things by text and role, so the PR lists every
  spec change with its reason and any other failure is a regression; every state hook gets a test.
- **No `restyle` flag.** The theme and the shell ship to everyone when they merge, and each feature switches when its
  PR merges, so for a while some screens are new and some old inside the new theme and shell. Reason: a flag would keep
  every legacy screen alive beside its replacement until the end, which is the double work this avoids. A feature that
  needs two PRs may hide its new screens behind a short-lived flag of its own ([Feature flags](../../conventions.md#feature-flags))
  until its last PR.
- **Visual baselines merge one PR at a time**, as the #41 plan says.
- **No repo-wide formatting pass.** A PR formats the files it touches; legacy files are deleted rather than formatted;
  the close-out formats what is left.

## Information architecture

**Three destinations: Train, Results, More.** Reason: the two daily jobs get one tap each, and everything else is a
grouped list, as in GitHub's mobile app.

- **Train** (`#/today`): the active workout. A `…` menu on the title bar holds the rarer actions: Different session
  (only before any set is logged, as today), Log a workout (`#/oneoff`) and Overview. The calendar icon opens a week
  strip; a past day opens in Results.
- **Results** (`#/history`): logged days and reviews in one list, newest first, grouped by month. **No filter.**
  Reason: reviews are one a week, so they don't crowd the list; add a filter when someone asks for one.
- **More** (`#/more`): a grouped list. *You*: Profile, Quick add. *Training*: Splits, Exercises. *App*: Settings,
  GitHub sync (only while connected), AI coach, About.

### Routes

| Route | Change | Reason |
|---|---|---|
| `#/more` | New: the More screen (today it renders About) | More needs a real home and a deep link |
| `#/more/about` | Stays About | Already there |
| `#/more/settings` | New home of Settings; `#/profile/settings` redirects | Settings is not part of Profile |
| `#/more/settings/developer` | New home of Feature flags; the old path redirects | Follows Settings |
| `#/more/sync` | New: the GitHub sync screen | Sync needs room for conflicts and set-aside copies |
| `#/more/coach`, `#/more/coach/about`, `#/more/coach/key` | New: AI coach settings, About the AI coach, the key form (#118) | Setup mirrors GitHub sync; see AI coach |
| Everything else | Unchanged | Deep links and e2e specs keep working |

Fixed redirects use `REDIRECTS` in the routes table, so Back never lands on an old link. The one redirect that depends
on width (`#/more` to `#/profile` from 1024 px) lives in the shell and replaces the address, for the same reason.

## Navigation by size

| Width | Navigation | Layout |
|---|---|---|
| Under 600 px (phone portrait) | Bottom bar: Train, Results, More | One column |
| 600 to 1023 px (phone landscape, tablet portrait) | Rail on the left: the same three | One column, max 720 px wide, centred |
| 1024 px and up (tablet landscape, laptop and wider) | Labelled sidebar: Train, Results, then every More item under its group | List and detail side by side |

- **Breakpoints are 600 and 1024 px.** Reason: 600 px is the usual phone/tablet split (Android's window size
  classes), 1024 px is where a 360 px list and a readable detail fit side by side, and both split the seven visual-test
  sizes cleanly.
- **From 1024 px there is no More item and no More screen**: its rows are already in the sidebar, so the shell
  redirects `#/more` to `#/profile`. Reason: a list of links next to the same list of links is noise.
- **List and detail from 1024 px**: Results, Exercises and Splits show their list on the left and the picked item on
  the right; picking another item replaces the detail. Train shows the exercise list on the left and the active
  exercise (entry, rest timer) on the right. Reason: one pattern everywhere, and it answers the "second Train column"
  question from the review without a special case. The list pane is `listPaneWidth` (360 px) and the detail stops at
  `detailMaxWidth` (960 px), so a 1920 px screen doesn't stretch a form across it.
- **The past-day view** is built by the train feature (it is the same entry as today's workout). Results can't import
  it, so `src/app/` passes it into Results: as the `#/history/:day` screen, and as the detail slot of Results'
  `ListDetail` from 1024 px. Train's restyle builds and exports it; Results' restyle takes it as a slot.
- **Train in phone landscape** is the one exception to one column under 1024 px: the screen is too short for the set
  table and the entry stacked, so the entry sits beside the table, with a compact title bar.
- **Sheets become centred dialogs from 600 px.** Reason: a bottom sheet on a wide screen puts the action far from the
  content.
- **Left-handed mode mirrors** the bar, rail, sidebar, panes, steppers and button rows. Reason: the reach problem it
  solves exists at every size.

## Back navigation

- **Back goes up, not back.** Every screen below a destination shows Back in its title bar, and Back opens the parent
  route (`#/splits/Pull%20A/edit` → `#/splits/Pull%20A` → `#/splits` → `#/more`). Reason: deep links and reloads have
  no history, so `history.back()` can leave the app or loop.
- **Destinations have no Back**: Train, Results, More, and from 1024 px every sidebar item. In a list and detail view
  the detail has no Back, because the list is beside it. So a chain of Backs depends on width: under 1024 px
  `#/splits/Pull%20A/edit` goes up three times to `#/more`; from 1024 px `#/splits` is a sidebar item and the chain
  ends there.
- **Edit screens** (`…/edit`, `new`) keep Cancel and Save in the action row; Cancel and Back both go to the parent.

## Dead ends and duplicate paths

| Today (evidence) | Decision | Reason |
|---|---|---|
| Past days open inside Train with "Back to today's workout" (`Workout.tsx:319`) | The week strip opens past days at `#/history/:day`; Back goes to Results | One place for the past, and Train only ever shows today |
| Settings at `#/profile/settings` but opened from the menu (`Shell.tsx:31`) | `#/more/settings`, old link redirects | The route matches where you find it |
| Leaving the sample data means "Change data folder" (`SettingsScreen.tsx`) | While on sample data, Settings shows **Reset sample data** and **Stop using sample data** (confirm, then Welcome) | Says what it does; no folder talk for a demo |
| A planned day not done shows "planned · 0/2" with nothing to do (`HistoryScreen.tsx`) | It shows **Not done** and offers **Log it now**; no Bump button (see below) | Gives the row an action |
| Sync status only inside Settings (`SyncCard.tsx`) | A GitHub sync row in More (and in the sidebar) opens `#/more/sync`, with a count when a file needs a choice | A conflict that waits on you must be findable |
| Two ways to log a set on another day: day picker in Train and Quick add | Keep both: Quick add is for a single set on any day; the past day in Results is for a whole session | Different jobs; the day picker in Train goes away |

## Behaviour decisions

### Bump, don't skip (#29): no Bump button

**The rule is automatic; there is no manual Bump control anywhere.** Reason: under #29 a session done out of turn
already pushes the due one back, so a missed session simply stays next up; a button would offer a second way to do
what the rule already does.

- Train's Up next card says which session is next; after a different session, it is the one that was due.
- A planned day not done shows **Not done** in Results with **Log it now**, and the session stays next up.
- **The rule has a short memory.** Keep the session that is due and a set of sessions done out of turn since it
  became due; at the start the due session is the rotation's first. Doing the due session moves "due" to the next session in the rotation, passing over any in that set,
  and then empties the set. Doing another rotation session adds it to the set. Anything outside the rotation changes
  nothing. Reason: an out-of-turn session counts only until the due one is done, so repeats months ago can't change
  today's Next up (a queue that remembers every session did, on a real three-month log).
- The rule lives in the plan engine (`lib/active.ts`) and is documented in the Rotation section of
  `lib/store/CONTRACT.md`. The coach plugin counts the rotation too, so the app and the coach can disagree after a
  swap until the coach uses the same rule; that is tracked separately and #29 waits on Paul's call about it.

### Rest timer

**A count-up timer starts when a set is logged and shows in the entry, next to the next set: "Rest 1:24".** It resets
on the next Log set, stops when the exercise is done, and is not saved. No countdown, sound or notification for now.
Reason: it needs no data-format change, no permission prompt and no background work on Android, and a count-up is
right whatever the program's rest is.

- It lives in the Train state hook, in memory: a reload drops it. Reason: no new store for a value that is only useful
  for two minutes.
- It respects `prefers-reduced-motion` (no ticking animation; the number still updates).
- Countdown with an alert, from the program's rest, is a later issue if wanted.

### More and GitHub sync as screens

**Both become full screens** (`#/more`, `#/more/sync`). Reason: a popup can't be deep linked or shown in a sidebar, and
sync's conflict choices need room. The sync screen keeps exactly today's states and actions from `SyncCard.tsx` and
[docs/github-sync.md](../../github-sync.md): synced, waiting, syncing, unreachable, conflict (Keep mine or Keep
GitHub's), set-aside copies (Put back or Delete), Disconnect (confirm, then Welcome). Connecting stays a welcome-screen
step. Reason: changing the data source mid-use is a separate feature.

### Exercise filters

**One Filter button opens a sheet (a dialog from 600 px) with the filter groups; active filters show as dismissible
tags under the search box** (Fluent `TagGroup`). Reason: a sheet holds any number of values and longer translations,
and tags show at a glance what is filtered.

### Deferred, not in this restyle

- **Full calendar view.** The week strip covers getting to a recent day; older days are in Results.
- **Measurements chart.**
- **Countdown rest timer** (above).

## AI coach (#118)

The in-app chat of epic [#117](https://github.com/Mardzy/tallylift/issues/117): type what you did or want on any screen
and it logs sets, changes your split, adds bodyweight and measurements, and answers questions. Paul's decisions from
#117 and #118 are taken as given here (own API key on the device, guards and no range limits, Apply for structure and
deletes, Undo on every write, at most 20 writes a turn before the rest wait for Apply); this section adds the layout and behaviour the build issues
#127 to #131 need. Prototype: the ten "AI coach" journeys; screenshots at 360 px (light, dark + left-handed) and the
wide panel sizes are in the project files, `tallylift/chat/`.

### Names: AI coach and the coach plugin

- **The person only ever sees "AI coach"**, two words, never "coach" or "chat" alone: the More row, the floating
  button, the panel title, About the AI coach, Set up the AI coach. Code keeps `chat` (`src/features/chat/`,
  `e2e/chat.spec.ts`, `@chat`). Reason: "coach" alone already means the coach plugin in this app.
- **The coach plugin's things are named for what they are**, never "the coach": Results says **Weekly review**
  (today "Coach review", `HistoryScreen.tsx`), the review's lead says "Your weekly reviews", the review page's
  "What the coach saw" (`Analysis.tsx`) becomes **What the review found**, and setup text says **coach plugin data**
  (`FirstRun.tsx`, `GitHubSetup.tsx`, the folder check). Each rename lands with that screen's feature PR (Results
  #87, first run #90, sync #91). Reason: two things called "coach" would read as one.
- AI coach settings and About say once that the AI coach is separate from the coach plugin that writes the program
  and weekly reviews.

### Ways in

- **The floating button** (`AI coach`, sparkle icon and label, 48 px tall, `aria-label` "AI coach") on every screen
  inside the shell; not in first run and not on the AI coach's own settings screens.
- **Train's `…` menu** also has an **AI coach** row, because the button yields to Log set on Train (below).
- **More → AI coach** (`#/more/coach`), in the *App* group after GitHub sync, before About; from 1024 px it is a
  sidebar item in the same place. Its secondary text is the status: **Not set up**, or **Ready · <model>**.
- Not in first run (it stays short) and not in Settings.

### The floating button

| Layout | Position |
|---|---|
| Bottom bar (under 600 px) | 16 px above the bar and 16 px from the right edge (`spacingHorizontalL`) |
| Rail and sidebar (600 px and up) | The content area's bottom-right corner, 24 px in (`spacingHorizontalXXL`), never over the rail or sidebar |
| Left-handed | Mirrored: bottom-left of the content area |

- **Surface, not accent**: `colorNeutralBackground1` with a `colorNeutralStroke2` border and `shadow8`, the glyph in the
  AI coach's tile colour (lavender). Reason: the accent is kept for each screen's one primary action.
- **It never covers a primary action.** While a primary button (Train's Log set or Next, a form's Save) is under it,
  it fades out (`durationFast`; instant under `prefers-reduced-motion`) and leaves the tab order; it comes back when
  that row scrolls clear. Reason: under 420 px Log set is full width, so a fixed button would sit on it; a stray tap
  mid-set costs more than a short scroll, and Train's `…` menu is always there.
- **Content scrolls clear of it**: screens inside the shell get bottom padding of the button's lane (button + two
  gaps, plus the bar under 600 px), so the last row can always scroll out from under it.
- Hidden while the AI coach is open and while the on-screen keyboard is up (it would sit on the keyboard's edge).

### Sheet and side panel

| Width | Surface | Fluent |
|---|---|---|
| Under 600 px | Bottom sheet, 95% of the height, over a scrim; tapping the scrim closes it | `OverlayDrawer` position bottom |
| 600 to 1439 px | Side panel 400 px wide over the content, full height, no scrim: the screen behind still works | `OverlayDrawer` position end, `modalType="non-modal"` |
| 1440 px and up | Side panel 400 px wide beside the content, which narrows | `InlineDrawer` position end |

- **Why not a centred dialog from 600 px like other sheets**: a conversation is long-lived and you watch the screen
  change behind it; at 1440 px sidebar 240, list 360, panel 400 still leave a readable detail pane. Below 1440 px an
  inline panel would squeeze the detail under 300 px, so it overlays.
- **Left-handed**: the side panel opens on the left (away from the mirrored sidebar), and the header and composer
  mirror. Your messages stay on the trailing side, as in every chat.
- **Header**: title "AI coach", under it one line **Sees: <screen context>** (for example "Train · Pull A · Underhand
  Lat Pulldown"), one line truncated with an ellipsis (the full text is its tooltip and accessible name), then **New
  conversation** (only once there are messages) and **Close**, both 48 px icon buttons. The Sees line replaces the
  screen-context chip #130 first described: it costs no transcript space.
- **Composer** at the bottom: a multi-line text field (grows to about five lines), **Send** as a 48 px accent icon
  button (disabled while empty), Enter sends and Shift+Enter adds a line. Under it, in `Caption1`: the model and "dictate
  with your keyboard's mic". No microphone of our own: keyboard dictation is the voice path until #133.
- **Close** (button, scrim, Escape, Android back) returns to exactly the screen, scroll position and focus you left,
  focus going back to the button or menu row that opened it. The conversation stays until New conversation or the
  app closes; it is never saved (#127).
- **Screen context**: the screen, day, session and exercise on screen go with every message, so "50 for 10" lands
  on the exercise showing on Train. Off Train, a set with no exercise named gets a question back, not a guess. With
  the side panel open, navigating updates the Sees line.
- **Links in answers**: an answer can end with a button to the screen it came from ("Open Wed 16 Dec"). On a phone
  it closes the sheet and opens that route; with a side panel the panel stays open. Back from there goes up as usual.

### Transcript anatomy

| Item | Looks like | Used for |
|---|---|---|
| Your message | `colorNeutralBackground1Hover` bubble on the trailing side, `borderRadius2XLarge` | What you sent |
| Answer | Plain `Body1` text, no bubble, full width; may end with a link button or suggestion chips | The AI coach's words |
| Action line | One row per write: success check icon, what changed and its before → after, **Undo** as a 48 px text button; stroke `colorNeutralStroke2`, `borderRadius2XLarge` | Every write that applied |
| Undone line | The same row struck through, tertiary text, "Undone", no buttons | After Undo |
| Confirm card | Card with a "Needs your OK" pill, a title that is the question, the change (a list with − and + lines for edits, the whole split for a new one), then **Apply** (primary) and **Cancel** | Structure, and numbers you didn't type this turn |
| Delete card | The same card with a danger border and pill, **Delete** as a danger button with the trash icon | Every delete |
| Cancelled line | One muted line: "<title> · Cancelled, nothing changed" | After Cancel |
| Working line | Three dots and what it is doing ("Building your split…"), Send becomes **Stop** | While streaming |
| Error | Fluent `MessageBar` in the transcript, with its action | The error codes below |

- **What applies straight away** (an action line): sets (log, change, start the due session), bodyweight,
  measurements and profile details, when every number came from what you typed this turn.
  Starting the session that is due counts as a set-level write because it is the same as tapping Start on Train and
  changes nothing in the rotation; a different session is structure. (This reads Paul's "sessions need Apply" as the
  rotation, not the due one; one line in the PR asks him to confirm.)
- **No toast with Undo** for the AI coach's writes: the action line in the transcript is the one place for Undo.
  Reason: on a phone a toast would sit over the sheet's header, and two Undos for one write invite a double undo.
- **What waits for Apply** (a confirm card): a different session today, sessions, slots, the rotation, splits and
  exercises, and any write whose numbers you didn't type this turn ("same as last time").
- **Every delete** is a delete card. Every applied card turns into an action line with Undo.
- **Undo** reverts that one write through the same command and stays available for the conversation. If the file
  changed since, Undo fails with the stale message instead of overwriting.
- **Different session** follows Train's rule: not once sets are logged; the answer says so and offers Log a workout.
- **Skip or bump**: there is none (#29); the AI coach explains that the due session stays next up and offers a swap.
- **A new split** is one card showing every session and the rotation; Apply starts it (the current split goes to
  Saved splits, as the builder does) and its line has **Open** to Splits, where the plan editor takes over. This
  replaces #32's flow.
- **Stop** ends the turn: writes already applied keep their lines and Undo; nothing else is written.
- `aria-live="polite"` on the transcript; each action line is `role="status"` and its Undo names the change.

### Empty and no-key states

- **Ready, no messages**: the AI coach tile, "What did you do, or what do you need?", one line on the confirm rule, and
  three suggestion chips for the screen (Train: "50 for 10, then 50 for 7", "Same as last time", "What did I lift
  last Pull A?"; Splits: build, swap an exercise, change the rotation; Profile: bodyweight and waist; elsewhere a mix).
  A chip fills the composer; it does not send.
- **No key**: the button still shows on every screen. The sheet shows the tile, a two-line pitch ("Log and change
  things by typing… It uses your own Anthropic API key, billed to you."), **Set up the AI coach** (primary, full
  width) and **Not now**. No composer.

### Setup screens

Mirrors GitHub sync (More and GitHub sync as screens). Back goes up: About and key → AI coach → More. From 1024 px
`#/more/coach` is a sidebar item, so the chain ends there (Back navigation).

| Route | Screen | Holds |
|---|---|---|
| `#/more/coach` | AI coach | Status card (Not set up, with **Set up the AI coach**; or Ready, model and the key's last four characters), API key group (Replace key, Remove key with a confirm dialog), Model (`RadioGroup`: Opus 5.5 default, Sonnet 5.5, Haiku 5.5, each with a one-line cost hint), Help (About the AI coach), the line separating it from the coach plugin |
| `#/more/coach/about` | About the AI coach | Cards: What it does (with examples and the confirm rule), Your own API key (pay as you go, **not part of a Claude Pro or Max subscription**), What it costs, It's optional, How to get a key (three steps with links, spend limit and top-up links), Privacy. **Get started** at the end while there is no key |
| `#/more/coach/key` | Add your API key (Replace API key) | Password field, hint "Starts with sk-ant-. It stays on this device and is never synced.", **Check and save** (shows Checking… while the one cheap call runs) and Cancel; `bad_key` and `offline` show under the field and nothing is saved |

- **From the chat**: Set up the AI coach opens About with the stack More → AI coach → About; Get started opens the
  key form. A checked key returns to the screen you started from with the AI coach open and a toast "Key checked.
  The AI coach is ready". Back or Cancel instead goes up into More, as everywhere else.
- **From More**: a checked key returns to `#/more/coach` (toast "Key replaced" when replacing).
- **Remove key**: confirm dialog "Remove your API key?", then Not set up, toast "Key removed from this device", and
  the conversation is cleared.
- The About copy above is the wording #127 builds from (`strings.ts`); its links and the cost line are checked when
  it is built.

### Errors and guards

Each is a `MessageBar` in the transcript; nothing in it is ever a partial write.

| Code | Intent | Message (short form) | Action |
|---|---|---|---|
| `no_key` | none | The no-key state (above), not a message | Set up the AI coach |
| `bad_key` | danger | Anthropic didn't accept your API key. | **Fix the key**: the key form, back to the chat after |
| `no_credit` | danger | Your Anthropic account is out of credit. Top up in the Claude Console, then try again. | Try again |
| `offline` | warning | You're offline; everything else in TallyLift still works and syncs later. | Try again |
| `rate_limited` | warning | Too many messages in a short time. Try again in <seconds from retry-after>. | Try again |
| `overloaded` | warning | Claude is busy right now. Try again in a moment. | Try again |
| `refused` | info | The AI coach can't help with that. | none |
| `too_long` | info | This conversation is too long to continue. | **New conversation** |
| `not_found` (guard) | danger | There's no exercise called "Bench Press" in Push A, so nothing was written. | One chip per candidate the command returns ("Incline Press"); a chip resends the message with that name |
| `stale` (guard, or Undo) | warning | Your log changed on another device while the AI coach was working, so nothing was written. | Try again |

- Codes come from `lib/`: `no_key`, `bad_key`, `offline`, `rate_limited`, `overloaded`, `refused`, `too_long` from the
  agent loop (#126), `no_credit` too (the API's "credit balance too low" error, added to #126 and #131 with this
  spec), and the guard codes `not_found` and `stale` from the commands and the undo journal (#120). The words live in
  the chat feature's `strings.ts`. Try again resends the last message (#131).
- Offline also shows the app's offline banner; the composer stays usable so a message can be retried.
- **More than 20 writes in one message** is not an error: as #120 says, the first 20 apply with their action lines
  and the rest wait on **one confirm card** listing them ("12 more changes"), with Apply and Cancel.

### New components

For #84 or the chat build issues; all generic except the chat's own.

| Component | Fluent base | Owner |
|---|---|---|
| `FloatingButton` (label, icon, yields to a primary action) | `Button` | #130 |
| `ChatSurface` (bottom sheet, overlay or inline panel by width; not `Sheet`, which becomes a centred dialog from 600 px) | `OverlayDrawer`, `InlineDrawer` | #128 |
| Chat transcript, message, composer, working line | `Textarea`, `Button` | #128 |
| `ActionLine` (what changed, Undo) and `ConfirmCard` (Apply or Delete, Cancel) | `Card`, `Button` | #129 |
| `RadioRow` for the model picker | `RadioGroup`, `Radio` | #127 |

## Token plan

All colours are set once, in `src/theme.ts`, as values of Fluent v9 tokens; components only ever use `tokens.*`.
Fluent token names are the contract; the GitHub-like values are the look.

### Colour

| Role | Light | Dark | Fluent v9 token |
|---|---|---|---|
| Page background | `#f6f8fa` | `#010409` | `colorNeutralBackground2` (and `Background3`, so legacy pages match) |
| Surface (cards, list groups, bars) | `#ffffff` | `#0d1117` | `colorNeutralBackground1` |
| Surface hover, pressed | `#f0f3f6` | `#161b22` | `colorNeutralBackground1Hover`, `…Pressed` |
| Text | `#1f2328` | `#f0f6fc` | `colorNeutralForeground1` |
| Secondary text | `#59636e` | `#9198a1` | `colorNeutralForeground2` |
| Tertiary text | `#656d76` | `#7d8590` | `colorNeutralForeground3` |
| Stroke | `#c8d1da` | `#3d444d` | `colorNeutralStroke1` |
| Divider | `#e1e6eb` | `#262c36` | `colorNeutralStroke2` |
| Accent | `#c21f26` | `#c9302c` | `colorBrandBackground` (ramp built from it) |
| Text on accent | `#ffffff` | `#ffffff` | `colorNeutralForegroundOnBrand` |
| Accent text, links | `#b41c22` | `#ff8182` | `colorBrandForeground1`, `colorBrandForegroundLink` |
| Success | `#1a7f37` | `#3fb950` | `colorStatusSuccessForeground1` |
| Warning | `#9a6700` / `#fff8c5` | `#d29922` / `#2b2111` | `colorStatusWarningForeground1` / `Background1` |
| Danger | `#a40e26` / `#ffebe9` | `#ffa198` / `#2d1214` | `colorStatusDangerForeground1` / `Background1` |
| Selected segment | fill `#1f2328`, text `#ffffff` | fill `#f0f6fc`, text `#0d1117` | `colorNeutralBackgroundInverted`, `colorNeutralForegroundInverted` |
| Focus ring | `#0969da` | `#4493f8` | `colorStrokeFocus2` |

- **One accent, TallyLift red**, a little darker than today's `#d7262d` (4.99:1 with white) for margin: 5.97:1 light,
  5.33:1 dark. Reason: one accent is the GitHub look, and today each session repaints the whole header.
- **Session colours become icon-tile colours**; the coloured header band goes. `sessionTheme()` returns the one app
  theme for every session. Reason: the colour still identifies the session, without repainting the screen.
- **Danger is darker than the accent and always has an icon**, so an error never reads as the accent.
- **Strokes are for dividers.** `colorNeutralStroke1` is 1.55:1 on white, so an input's boundary also uses Fluent's
  own input styling (underline and fill), never the stroke alone.
- **Selected segments are neutral**, not the accent. Reason: the accent is kept for the one primary action.
- **High contrast**: Fluent's high-contrast theme is used as is when `forced-colors` is active.
- **Contrast**: the three neutral text colours pass 4.5:1 on the surface, the page background and the hover surface
  (light tertiary was darkened from `#6e7781` for that); accent text passes on the surface and page background; each
  status colour passes on its own status background. Status text is not used on the hover surface (light warning is
  4.37:1 there). A unit test checks exactly these pairs.

### Icon tiles

Ten tile colours from Fluent's palette. The tile is `colorPalette<Name>BorderActive`, which Fluent lightens in dark
mode, so the glyph flips with the theme: `colorNeutralForegroundInverted` (white in light, `#0d1117` in dark, set in
`appTheme`). Marigold is light in both themes, so its glyph is always `colorNeutralForeground1Static`. Reason: white
glyphs on six of the dark tiles fall under 3:1, and a dark glyph passes on all ten; tokens only, no pinned hex. A unit
test checks every tile and glyph pair is at least 3:1 in both themes.

| Tile | Fluent palette | App rows | Sessions (today's `SESSION_COLOUR`) |
|---|---|---|---|
| red | `Red` | Train | Pull A, unknown sessions |
| blue | `Blue` | Profile | Push A |
| green | `Green` | Results | Push B |
| orange | `DarkOrange` | Exercises | Legs |
| purple | `Purple` | Splits | |
| yellow | `Marigold` | Quick add | Pull B |
| slate | `Steel` | Settings | Reviews |
| pink | `Pink` | About | |
| teal | `Teal` | GitHub sync | |
| lavender | `Lavender` | AI coach (4.63:1 light, 7.81:1 dark) | |


### Type

Barlow for text, Barlow Condensed for numbers (weights, reps, timer), both bundled as today. Sizes come from Fluent's
typography components, never a `fontSize`.

| Use | Fluent component |
|---|---|
| Screen title | `Title3` (24/32) |
| Section header | `Subtitle2` (16/22) in `colorNeutralForeground2` |
| Row title, body | `Body1` (14/20); `Body1Strong` for emphasis |
| Row secondary text, hints | `Caption1` (12/16) |
| Weight and reps in the entry, timer | `Title2` (28/36) in Barlow Condensed |

Reason: Fluent's ramp already has every step the screens need, and the 13 and 15 px sizes in legacy code round to it.

### Size and space

| What | Value | Token |
|---|---|---|
| Radius | 6 (controls), 12 (cards, list groups), 16 (sheets, dialogs) | `borderRadiusLarge`, `borderRadius2XLarge`, `borderRadius3XLarge` |
| Spacing | 4, 8, 12, 16, 20, 24 | `spacing…XS`, `S`, `M`, `L`, `XL`, `XXL` |
| Divider, stroke | 1 px | `strokeWidthThin` |
| Elevation | Flat: lists and cards use a stroke, no shadow; menus and toasts `shadow8`; sheets and dialogs `shadow16` | `shadow8`, `shadow16` |
| Motion | `durationFast` for presses, `durationNormal` for sheets; none under `prefers-reduced-motion` | `duration…`, `curveEasyEase` |
| Tap target | 48 px minimum | `tapTarget` in `src/ui/tokens.ts` |
| Icon tile | 32 px square | `iconTileSize` in `src/ui/tokens.ts` |
| Button height | 48 px for every button | `buttonHeight` in `src/ui/tokens.ts` |
| Bars | Bottom bar 56 px, rail 80 px wide, sidebar 240 px wide | `src/ui/tokens.ts` |
| Breakpoints | 600, 1024 px | `src/ui/tokens.ts` |
| Single-column max width | 720 px | `src/ui/tokens.ts` |
| List pane, detail max width | 360 px, 960 px | `listPaneWidth`, `detailMaxWidth` in `src/ui/tokens.ts` |

### Buttons

Paul's rules, as one component (`src/ui/Button`):

- **One height, 48 px, for every button.** The primary action differs by colour (`appearance="primary"`), never by
  size. No oversized buttons.
- **12 px between buttons** (`spacingHorizontalM` / `spacingVerticalM`), side by side or stacked.
- **20 px between content and its action row** (`spacingVerticalXL`).
- **Under 420 px the primary is full width** and the secondary drops to a text button beneath it, still 48 px tall.
  Reason: thumb reach, and long translations wrap instead of truncating.
- Icon-only buttons are 48 × 48 and always have an `aria-label` from `strings.ts`.

## Components

`src/ui/` is #41's B2 library, built to this plan. Generic: no domain words, no data, all text through props.

| Component | Fluent base | Replaces | Used by |
|---|---|---|---|
| `Button` | `Button` | ad hoc buttons, `AddButton` in `Page.tsx` | every screen |
| `ActionRow` | – | button rows in sheets and forms | every form, sheet, dialog |
| `TitleBar` | – | `components/Header.tsx` | every screen |
| `SectionHeader` | `Subtitle2` | section headings | lists, Settings, Profile |
| `ListGroup`, `ListRow` | – | cards in `PhoneSession.tsx`, `Page.tsx` `useCards` | More, Settings, Splits, Exercises, Results, Profile |
| `IconTile` | – | session header bands | `ListRow`, session rows |
| `EmptyState` | – | per-screen empty text | Train, Results, Exercises, Splits |
| `SkeletonRows` | `Skeleton` | `Loaded.tsx` spinners | every list while loading |
| `Segmented` | `ToggleButton` group | theme, units, filters | Settings, Wizard |
| `Stepper` | `SpinButton` | weight and reps steppers | Train entry, slot edit |
| `Sheet` | `Drawer` (bottom) under 600 px, `Dialog` from 600 px | `components/sheetStyles.ts` | Train, filters, pickers |
| `ConfirmDialog` | `Dialog` | `ConfirmDialog.tsx` | every destructive action |
| `ListDetail` | – | – | Results, Exercises, Splits, Train from 1024 px |
| Navigation: `NavBar`, `NavRail`, `NavSidebar` | `TabList` | the bar in `Shell.tsx` | the shell (`src/app/`) |
| Toast | Fluent `Toaster` | `toast.tsx` | #41 B1; top of the screen, with a real Undo |
| Message bar | Fluent `MessageBar` | inline errors | offline, sync, validation, AI coach errors |

- **List rows**: icon tile, title, optional secondary text, optional trailing value; a chevron only when the row
  navigates. Dividers inset from the tile.
- **Title bar**: large title, up to two icon actions on the trailing side (a `…` menu when there are more), Back on
  the leading side when there is a parent. Compact (one line, `Subtitle1`) in phone landscape.

## Shared states

Every screen draws the same five states, from the components above:

| State | Shows |
|---|---|
| Loading | `SkeletonRows` in the screen's own layout, never a full-screen spinner |
| Empty | `EmptyState` with one action (Train: Build my split; Results: Go to Train) |
| Error | `MessageBar` (danger) with Try again |
| Offline (sync on) | `MessageBar` (warning): changes are saved and sync later |
| Normal | The screen |

## Architecture calls (part of #57)

These are only the architecture calls the restyle needs. The full review that #57 asks for
(`docs/architecture/review.md`, with a diagram) is still open; much of it is already settled by the #41 plan and
[docs/conventions.md](../../conventions.md) (state, data flow, forms, strings, tests). The calls the restyle adds:

- **Routes stay in one table** per feature module (#41 B1); this spec's route moves land with the shell PR.
- **Breakpoints and layout live in the shell and `ListDetail`**, never in a feature: a feature renders its list and
  its detail, and the shell decides whether they sit side by side.
- **Silo boundaries hold.** The only new home is `src/features/more/` (the More screen, silo 7).
- **i18n**: every new screen and the +40% text check are covered by the Code rules; segments and action rows wrap.
- **The coach contract changes only for #29's rotation rule**, recorded in `lib/store/CONTRACT.md`.

## Journey map

Entry, steps, branches and exit for each journey, as drawn in the prototype.

| Journey | Issue | Entry | Steps | Branches | Exit |
|---|---|---|---|---|---|
| First run: sample data | #48 | Welcome | Start, Train, first set, profile card | Not now, Add details, Add bodyweight | Settings, Stop using sample data, back to Welcome |
| First run: build my split | #48, #51 | Start | Builder: how to train, sessions, edit, check | Not sure or a popular split skips Sessions (3 steps); Save and exit leaves a draft | Train with the first-session hint, or Train with Continue / Discard draft |
| First run: start empty | #48 | Start | Start empty | none | Train's empty state with Build my split |
| First run: GitHub or a folder | #48, #55 | Start | Repo, branch, token; connecting | Classic token refused; desktop folder without coach plugin data | Train |
| Log today's workout | #49 | Train | Inline entry, Log set, Undo, rest timer, AMRAP set 3, extra set, Next | Tap a logged set to edit or delete; Mark exercise done | Workout done, then Results |
| Different session, one-off, past day | #49 | Train | Up next, session picker, `…` menu, Log a workout, week strip | Different session blocked once sets are logged | Results day, or back to Train |
| Results and a review | #50 | Results | Done day, edit a set, not-done day, weekly review | Log it now | Back to Results |
| Splits | #51 | More | Splits, session, slot, edit split, pause, saved split | New session, remove (confirm), popular, Build a new split (confirm) | Train paused with Resume, or the builder |
| Exercise library | #52 | More | Search, Filter sheet, detail, new or edit | No results; archive | Back to the list |
| Profile | #53 | More | Profile, bodyweight entry, measurements, edit | Imperial height in feet and inches; validation errors | Back to Profile |
| Settings | #54 | More | Theme, left-handed, units, data folder | Change data folder (confirm); Reset or Stop sample data | Welcome |
| Sync | #55 | More | Synced, waiting, unreachable, conflict, set-aside copy | Keep mine or Keep GitHub's; Put back or Delete | Disconnect (confirm), Welcome |
| Shared states | #56 | Any screen | Offline, loading, error, empty Results, empty Train | Try again | The screen it came from |
| AI coach: open and close | #118 | The button on any screen, or Train's `…` menu | Sheet (phone), side panel over (600 to 1439 px) or beside (1440 px up); Sees line; chips | Button yields to Log set; left-handed mirror | Close: the same screen and scroll |
| AI coach: log sets | #118 | Train mid-workout | "50 for 10, then 50 for 7", action lines with Undo | Numbers not typed this turn: confirm card | Close: Train shows the sets and rest timer |
| AI coach: correct, delete, undo | #118 | AI coach on Train | "The second set was 8", Undo, "Delete the last set" | Delete card, Cancel | Action line with Undo, or Undone |
| AI coach: today's session | #118 | Train, up next | Start (applies), do another (confirm card) | Sets already logged: refused with Log a workout; skip: explained, swap offered | Train on the chosen session |
| AI coach: build a split | #118 | Any screen, here Splits | Describe it, working line, split card, Start this split | Stop; Cancel | **Open** to Splits and the plan editor |
| AI coach: edit structure | #118 | Splits, a session | Session diff card, rotation card | Delete split (red), Cancel | Action line with Open |
| AI coach: bodyweight and measurements | #118 | Profile | "Weighed 82.4, waist 86", "That was 82.1" | Delete an entry (red card) | Action lines with Undo |
| AI coach: ask | #118 | Any screen | Question, answer from the log | none | **Open Wed 16 Dec**: Results day (sheet closes on a phone) |
| AI coach: first use and the key | #118 | The button with no key, or More → AI coach | No-key sheet, About, key form, Check and save | Bad key, offline; Back goes up into More | The starting screen with the AI coach open; Remove key (confirm) |
| AI coach: errors | #118 | A message | `bad_key`, `no_credit`, `offline`, `rate_limited`, `overloaded`, `refused`, `too_long`, `not_found`, `stale`; past 20 writes | Fix the key; Try again; New conversation; a candidate chip; the rest on one confirm card | The conversation, nothing half written |

## Route coverage

Every route in `src/routes.tsx` and every screen outside the router, with its screen in the prototype.

| Route or screen | Prototype screen | Note |
|---|---|---|
| Welcome, Start (`FirstRun.tsx`) | `welcome`, `start` | "Use an existing data folder" only on desktop, as today |
| Folder picker | `folder` | Checking the folder holds coach plugin data before using it |
| GitHub setup (`GitHubSetup.tsx`) | `github`, `connecting` | With branch and the classic-token error |
| `#/today` | `today` | Active, Up next, No active split with Resume, empty, draft card, first-session hint, profile card |
| `#/today` Overview | `overview` | In the `…` menu |
| `#/oneoff` | `oneoff` | Save as spare or Add to rotation |
| `#/history`, `#/history/:day`, `#/history/review/:id` | `history`, `day`, `review` | Review stays read-only (accepting proposals would change the coach contract) |
| `#/splits` and its sub-routes | `splits`, `splitedit`, `popular`, `sessionedit`, `session`, `slot` | |
| `#/build` | `wiz` | 3 or 4 steps |
| `#/exercises` and its sub-routes | `exercises`, `exnew`, `exdetail`, `exedit` | Filter sheet as decided above |
| `#/profile` and its sub-routes | `profile`, `profileedit`, `weight`, `measure` | |
| `#/profile/quick-add` (`LogSet.tsx`, Quick add) | `quickadd` | |
| `#/more` | `more` | New |
| `#/more/about` | `about` | |
| `#/more/settings` (was `#/profile/settings`) | `settings` | |
| `#/more/sync` | `sync` | New |
| `#/more/coach`, `#/more/coach/about`, `#/more/coach/key` | `coach`, `coachabout`, `coachkey` | New (#118) |
| AI coach sheet and side panel (outside the router) | the AI coach panel, the button | On every screen inside the shell |
| `#/more/flag-example` | none | Developer placeholder behind its flag; not restyled |
| Confirm dialogs, toasts | dialogs, toast | Remove session, delete, discard draft, start new split, change folder, disconnect, stop sample data |

## History

- **Draft and round 1 review (2026-12-18).** An adversarial review of the first prototype against #47 to #56 and
  `src/` found 20 issues (dead buttons, Log set drifting from today's inline entry, missing screens, sync not matching
  `docs/github-sync.md`, accessibility and i18n gaps); all were fixed in the prototype before these decisions.
- **Decisions (2026-12-18).** Paul delegated the open calls; this file records them. The draft that listed them as
  proposals was PR #74, closed unmerged.
- **Review of the decisions (2026-12-18).** An independent review found the first #29 rule remembered every session
  forever, the icon-tile glyphs failed in dark mode, and a few issues overlapped; all fixed above. Mockups at every size
  stay in the prototype, not in the repo, by Paul's choice.
- **Refactor and restyle combined (2026-12-19).** Paul merged the #41 cleanup and the restyle into one PR per feature
  and dropped the `restyle` flag, so no feature is worked twice; see How the restyle lands.
- **AI coach journey map (2026-12-20).** #118 added the AI coach to the prototype (ten journeys) and the AI coach
  section above, from Paul's decisions in #117 and #118; it also names the coach plugin's screens apart from it.
