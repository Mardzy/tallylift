# AI coach: feature spec

The detailed spec of the AI coach, from #118. The global rules (navigation, Back, tokens, components, shared states)
are in [navigation.md](navigation.md) and [foundations.md](foundations.md), indexed in [README.md](README.md), and
apply here; this file only adds what the AI coach needs.

The in-app chat of epic [#117](https://github.com/Mardzy/tallylift/issues/117): type what you did or want on any screen
and it logs sets, changes your split, adds bodyweight and measurements, and answers questions. Paul's decisions from
#117 and #118 are taken as given here (own API key on the device, guards and no range limits, Apply for structure and
deletes, Undo on every write, at most 20 writes a turn before the rest wait for Apply); this file adds the layout and behaviour the build issues
#127 to #131 need. Prototype: the ten "AI coach" journeys; screenshots at 360 px (light, dark + left-handed) and the
wide panel sizes are in the project files, `tallylift/chat/`.

## Names: AI coach and the coach plugin

- **The person only ever sees "AI coach"**, two words, never "coach" or "chat" alone: the More row, the floating
  button's accessible name, the panel title, About the AI coach, Set up the AI coach. Code keeps `chat` (`src/features/chat/`,
  `e2e/chat.spec.ts`, `@chat`). Reason: "coach" alone already means the coach plugin in this app.
- **The coach plugin's things are named for what they are**, never "the coach": Results says **Weekly review**
  (today "Coach review", `HistoryScreen.tsx`), the review's lead says "Your weekly reviews", the review page's
  "What the coach saw" (`Analysis.tsx`) becomes **What the review found**, and setup text says **coach plugin data**
  (`FirstRun.tsx`, `GitHubSetup.tsx`, the folder check). Each rename lands with that screen's feature PR (Results
  #87, first run #90, sync #91). Reason: two things called "coach" would read as one.
- AI coach settings and About say once that the AI coach is separate from the coach plugin that writes the program
  and weekly reviews.

## Ways in

- **The floating button**: the text **AI** followed by a chat icon, 48 px tall, `aria-label` "AI coach" (Paul,
  2026-12-20: short enough not to crowd the screen; screen readers still hear the full name), on every screen inside
  the shell; not in first run and not on the AI coach's own settings screens.
- **Who sees the button** (Paul, 2026-12-26): with a saved key, always. With no key, only until the AI coach is first
  opened: the no-key sheet offers **Hide the AI button**, and leaving without adding a key hides it too. It comes back
  when a key is added; removing the key hides it again. Train's **AI coach** row follows the same rule. More → AI
  coach is always there.
- **Train's `…` menu** (button "More actions" in the title bar) also has an **AI coach** row, because the button yields to Log set and the weight and reps steppers on Train (below).
- **More → AI coach** (`#/more/coach`), in the *App* group after GitHub sync, before About; from 1024 px it is a
  sidebar item in the same place. Its secondary text is the status: **Not set up**, or **Ready · <model>**.
- Not in first run (it stays short). Settings is not the AI coach's own screens, so the floating button shows there too.

## The floating button

| Layout | Position |
|---|---|
| Bottom bar (under 600 px) | 16 px above the bar and 16 px from the right edge (`spacingHorizontalL`) |
| Rail and sidebar (600 px and up) | The content area's bottom-right corner, 24 px in (`spacingHorizontalXXL`), never over the rail or sidebar |
| Left-handed | Mirrored: bottom-left of the content area |

- **Surface, not accent**: `colorNeutralBackground1` with a `colorNeutralStroke2` border and `shadow8`, the glyph in the
  AI coach's tile colour (lavender). Reason: the accent is kept for each screen's one primary action.
- **It never covers a primary action.** While a primary button (Train's Log set or Next, a form's Save) or Train's weight and reps steppers are under it,
  it fades out (`durationFast`; instant under `prefers-reduced-motion`) and leaves the tab order; it comes back when
  that row scrolls clear. Reason: under 420 px Log set is full width, so a fixed button would sit on it; a stray tap
  mid-set costs more than a short scroll, and Train's `…` menu has the same way in.
- **Content scrolls clear of it**: screens inside the shell get bottom padding of the button's lane (button + two
  gaps, plus the bar under 600 px), so the last row can always scroll out from under it.
- Hidden while the AI coach is open and while the on-screen keyboard is up (it would sit on the keyboard's edge).

## Sheet and side panel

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
- **Header**: title "AI coach" (with "Not set up" under it while there is no key), then **New conversation** (only once there are messages) and **Close**, both 48 px
  icon buttons.
- **Composer** at the bottom, laid out as in the Claude app: one rounded box with a multi-line text field without a
  border of its own (grows to about five lines) and a row under it: **plus** (disabled, a placeholder), the model as a
  chip, then **Send** as a 48 px round accent button (disabled while empty). Enter sends and Shift+Enter adds a line. On
  Android (#133) a **mic** button sits before Send: tap to listen, tap again to stop; the words appear in the field as
  they are heard, after what was typed, and are never sent for you. A line above the buttons reads "Listening…" or, if
  nothing came, why (no microphone permission, nothing heard, offline); otherwise there is no line. Elsewhere there is no
  mic and keyboard dictation is the voice path. Hands-free and spoken replies are still #133.
- **Close** (button, scrim, Escape, the system Back, see [Back navigation](navigation.md#back-navigation)) returns to exactly the screen, scroll position and focus you left,
  focus going back to the button or menu row that opened it. The conversation stays until New conversation or the
  app closes; it is never saved (#127).
- **No screen context** (Paul, 2026-12-20): the AI coach carries nothing from the screen behind it and is the same
  chat on every screen. It works from the data folder: for a set with no exercise named ("50 for 10"), the exercise is
  the **first exercise in today's workout with sets left**, read from today's log; an exercise the person names wins;
  with no workout today, or every set of today's workout already logged, it asks which exercise, rather than guessing. A correction or delete with no exercise named
  ("the second set was 8") applies to the exercise the AI coach last logged in this conversation, else that same
  first exercise. Reason: one rule that gives the same answer from
  any screen, and no screen has to publish state for the chat.
- **Links in answers**: an answer can end with a button to the screen it came from ("Open Wed 16 Dec"). On a phone
  it closes the sheet and opens that route; with a side panel the panel stays open. Back from there goes up as usual.

## Transcript anatomy

| Item | Looks like | Used for |
|---|---|---|
| Your message | `colorNeutralBackground1Hover` bubble on the trailing side, `borderRadius2XLarge` | What you sent |
| Answer | Plain `Body1` text, no bubble, full width; may end with a link button or suggestion chips | The AI coach's words |
| Action line | One row per write: success check icon, what changed and its before → after, **Undo** as a 48 px text button; stroke `colorNeutralStroke2`, `borderRadius2XLarge` | Every write that applied |
| Undone line | The same row struck through, tertiary text, "Undone", no buttons | After Undo |
| Confirm card | Card with a "Needs your OK" pill, a title that is the question, the change (a list with − and + lines for edits, the whole split for a new one), then **Apply** (primary; it may name the change, such as "Log it" or "Start this split") and **Cancel** | Structure, and numbers you didn't type this turn |
| Delete card | The same card with a danger border and pill, **Delete** as a danger button with the trash icon | Every delete |
| Cancelled line | One muted line: "<title> · Cancelled, nothing changed" | After Cancel |
| Working line | Three dots and what it is doing ("Building your split…"), Send becomes **Stop** | While streaming |
| Error | Fluent `MessageBar` in the transcript, with its action | The error codes below |

- **What applies straight away** (an action line): adding or changing a set, a bodyweight or measurement entry (an
  earlier one too) or a profile detail, and starting the due session, when every number came from what you typed this
  turn, exactly as typed: "62,5" is 62.5, so a set sent as 62 kg or 5 reps from it asks first on a confirm card. So does "1,000" (a thousands separator or a
  decimal comma, nobody can tell), and a number the phrase gives one role but the call puts in the other ("60 for
  8" sent as 8 kg for 60 reps). A phrase with no cues ("60 8") has no roles and applies. Any ambiguity asks first
  (Paul, 2026-12-21).
  Changing an entry is treated like changing a set: your own numbers, shown before → after, with Undo.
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

## Empty and no-key states

- **Ready, no messages**: the same on every screen: the AI coach tile, "What did you do, or what do you need?", one
  line on the confirm rule, and three fixed suggestion chips ("50 for 10, then 50 for 7", "Weighed 82.4 this
  morning", "What did I lift last Push day?"). A chip fills the composer; it does not send.
- **No key**: the button shows until the AI coach has been opened once (see Ways in). The sheet shows the tile, a two-line pitch ("Log and change
  things by typing… It uses your own Anthropic API key, billed to you."), **Set up the AI coach** (primary, full
  width), **Hide the AI button** and a line saying a key can be added later in More → AI coach. No composer.

## Setup screens

Mirrors GitHub sync ([More and GitHub sync as screens](sync.md#more-and-github-sync-as-screens)). Back goes up: About and key → AI coach → More. From 1024 px
`#/more/coach` is a sidebar item, so the chain ends there ([Back navigation](navigation.md#back-navigation)).

| Route | Screen | Holds |
|---|---|---|
| `#/more/coach` | AI coach | Status card (Not set up, with **Set up the AI coach**; or Ready, model and the key's last four characters), API key group (Replace key, Remove key with a confirm dialog), Model (`RadioGroup`: Opus 5.5 default, Sonnet 5.5, Haiku 5.5, each with a one-line cost hint), Help (About the AI coach), the line separating it from the coach plugin |
| `#/more/coach/about` | About the AI coach | Cards: What it does (with examples and the confirm rule), Your own API key (pay as you go, **not part of a Claude Pro or Max subscription**), What it costs, It's optional, How to get a key (three steps with links, spend limit and top-up links), Privacy. **Get started** at the end while there is no key |
| `#/more/coach/key` | Add your API key (Replace API key) | Password field, hint "Starts with sk-ant-. It stays on this device and is never synced.", **Check and save** (shows Checking… while the one cheap call runs) and Cancel; a key that does not start with sk-ant- is refused on the device (`wrong_format`, "That is not an Anthropic key, so nothing was sent…") before any request; `bad_key` and `offline` show under the field and nothing is saved |

- **From the chat**: Set up the AI coach opens About with the stack More → AI coach → About; Get started opens the
  key form. A checked key returns to the screen you started from with the AI coach open and a toast "Key checked.
  The AI coach is ready". Back or Cancel instead goes up into More, as everywhere else.
- **From More**: a checked key returns to `#/more/coach` (toast "Key replaced" when replacing).
- **Remove key**: confirm dialog "Remove your API key?", then Not set up, toast "Key removed from this device", and
  the conversation is cleared.
- The About copy above is the wording #127 builds from (`strings.ts`); its links and the cost line are checked when
  it is built.

## Errors and guards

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
| `unknown` | danger | Something went wrong talking to Claude, and nothing was half written. | Try again |
| `step_limit` (loop) | info | The AI coach stopped after too many steps. Say what's still to do and it will carry on. | none |
| `not_found` (guard) | danger | There's no exercise called "Bench Press" in Push A, so nothing was written. | One chip per candidate the command returns ("Incline Press"); a chip resends the message with that name |
| `stale` (guard, or Undo) | warning | Your log changed on another device while the AI coach was working, so nothing was written. | Try again |

- Codes come from `lib/`: `no_key`, `bad_key`, `offline`, `rate_limited`, `overloaded`, `refused`, `too_long`, `unknown` (any other
  failure) and `step_limit` (a message cut off after 12 model calls) from the agent loop (#126; a 504 counts as
  `overloaded`, a 408 as `offline`), `no_credit` too (the API's "credit balance too low" error, added to #126 and #131 with this
  spec), and the guard codes `not_found` and `stale` from the commands and the undo journal (#120). The words live in
  the chat feature's `strings.ts`. Try again resends the last message (#131).
- Offline also shows the app's offline banner; the composer stays usable so a message can be retried.
- **More than 20 writes in one message** is not an error: as #120 says, the first 20 apply with their action lines
  and the rest wait on **one confirm card** listing them ("12 more changes"), with Apply and Cancel.

## New components

For #84 or the chat build issues; all generic except the chat's own.

| Component | Fluent base | Owner |
|---|---|---|
| `FloatingButton` (short label, icon, accessible name, yields to a primary action) | `Button` | #130 |
| `ChatSurface` (bottom sheet, overlay or inline panel by width; not `Sheet`, which becomes a centred dialog from 600 px) | `OverlayDrawer`, `InlineDrawer` | #128 |
| Chat transcript, message, composer, working line | `Textarea`, `Button` | #128 |
| `ActionLine` (what changed, Undo) and `ConfirmCard` (Apply or Delete, Cancel) | `Card`, `Button` | #129 |
| `RadioRow` for the model picker | `RadioGroup`, `Radio` | #127 |

## Acceptance criteria

From #118; the build issues #127 to #131 check their part against these.

- Every journey below is in the prototype for every form factor, with entry, steps, branches and exit.
- Each AI coach surface (sheet, side panel, setup screens) has its empty, streaming, error and confirm states.
- The floating button's position is set for bar, rail and sidebar layouts, and at 360 px it never covers Log set or
  the bar.
- It uses the README's tokens and components (48 px buttons, cards, sheets); new components are listed above with
  their owning issue.
- This file answers, for each build issue in #117, every layout and behaviour question it would otherwise ask.
- Both ways into About and the key form (the button before it is hidden, More → AI coach) work, return to the starting
  screen, and Back goes up from each.
- Screenshots at 360 px in light and dark + left-handed, plus the wide panels, are in project files
  (`tallylift/chat/`) and Paul has signed off on them.

## Journey map

| Journey | Entry | Steps | Branches | Exit |
|---|---|---|---|---|
| AI coach: open and close | The button on any screen, or Train's `…` menu | Sheet (phone), side panel over (600 to 1439 px) or beside (1440 px up); the same empty chat everywhere | Button yields to Log set; left-handed mirror | Close: the same screen and scroll. Story: `screens-ai-coach--empty` |
| AI coach: log sets | Any screen, mid-workout | "50 for 10, then 50 for 7" lands on the first exercise with sets left today; action lines with Undo | Numbers not typed this turn: confirm card | Close: Train shows the sets and rest timer. Stories (`screens-ai-coach--`): `action-line`, `confirm-card`, `answer` |
| AI coach: correct, delete, undo | Any screen, mid-workout | "The second set was 8", Undo, "Delete the last set" | Delete card, Cancel | Action line with Undo, or Undone. Stories (`screens-ai-coach--`): `corrected-set`, `delete-card` |
| AI coach: today's session | Train, up next | Start (applies), do another (confirm card) | Sets already logged: refused with Log a workout; skip: explained, swap offered | Train on the chosen session |
| AI coach: build a split | Any screen, here Splits | Describe it, working line, split card, Start this split | Stop; Cancel | **Open** to Splits and the plan editor |
| AI coach: edit structure | Splits, a session | Session diff card, rotation card | Delete split (red), Cancel | Action line with Open |
| AI coach: bodyweight and measurements | Profile | "Weighed 82.4, waist 86", "That was 82.1" | Delete an entry (red card) | Action lines with Undo |
| AI coach: ask | Any screen | Question, answer from the log | none | **Open Wed 16 Dec**: Results day (sheet closes on a phone) |
| AI coach: first use and the key | The button (first time, no key), or More → AI coach | No-key sheet, About, key form, Check and save | Wrong key format (nothing sent), bad key, offline; Back goes up into More | The starting screen with the AI coach open; Remove key (confirm). Story: `screens-ai-coach--no-key`; the key check calls Anthropic, so no story runs it |
| AI coach: errors | A message | `bad_key`, `no_credit`, `offline`, `rate_limited`, `overloaded`, `refused`, `too_long`, `unknown`, `step_limit`, `not_found`, `stale`; past 20 writes | Fix the key; Try again; New conversation; a candidate chip; the rest on one confirm card | The conversation, nothing half written. Stories (`screens-ai-coach--`): `bad-key`, `no-credit`, `offline`, `overloaded`, `rate-limited`, `refused`, `too-long`, `over-twenty-writes`; `unknown`, `step-limit`, `stale` and `not-found` are in `screens-ai-coach-notices--` |

## Route coverage

| Route or screen | Prototype screen | Note |
|---|---|---|
| `#/more/coach`, `#/more/coach/about`, `#/more/coach/key` | `coach`, `coachabout`, `coachkey` | New (#118) |
| AI coach sheet and side panel (outside the router) | the AI coach panel, the button | On every screen inside the shell |
