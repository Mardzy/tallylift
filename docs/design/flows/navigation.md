# Navigation: destinations, sizes and Back

Shared rules of the restyle spec ([README.md](README.md)): what the app's screens are, how navigation changes with width, what Back does, and the dead ends the restyle removes. Every feature follows these.

## Information architecture

**Three destinations: Train, Results, More.** Reason: the two daily jobs get one tap each, and everything else is a
grouped list, as in GitHub's mobile app.

- **Train** (`#/today`): the active workout. A `…` menu on the title bar holds the rarer actions: Different session
  (only before any set is logged, as today), Log a workout (`#/oneoff`) and Overview. The calendar icon opens the
  [calendar](train.md#calendar-874); a past day opens in Results.
- **Results** (`#/history`): logged days and reviews in one list, newest first, grouped by month. **No filter.**
  Reason: reviews are one a week, so they don't crowd the list; add a filter when someone asks for one.
- **More** (`#/more`): a grouped list. *You*: Profile, Quick add. *Training*: Splits, Exercises. *App*: Settings,
  GitHub sync (always; the connect step until sync is connected), AI coach, About (titled **About**; it lists the credits).

### Routes

| Route | Change | Reason |
|---|---|---|
| `#/more` | New: the More screen (today it renders About) | More needs a real home and a deep link |
| `#/more/about` | Stays About | Already there |
| `#/more/settings` | New home of Settings; `#/profile/settings` redirects | Settings is not part of Profile |
| `#/more/settings/developer` | New home of Feature flags; the old path redirects | Follows Settings |
| `#/more/sync` | New: the GitHub sync screen | Sync needs room for conflicts and set-aside copies |
| `#/more/coach`, `#/more/coach/about`, `#/more/coach/key` | New: AI coach settings, About the AI coach, the key form (#118) | Setup mirrors GitHub sync; see [coach.md](coach.md#setup-screens) |
| `#/today/calendar` | New: the calendar (#874) | Days ahead and past in one place |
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
- **An exercise opened from a workout is a peek, not a route** (#739). **Details** on Train shows the exercise's page in
  a peek over the workout: a bottom sheet under 600 px, a centred dialog from 600 px (the workout stays visible behind
  the backdrop on the wide layouts too). The address does not change and the workout stays mounted, so its entry
  fields, scroll and open exercise are as they were (#741). It closes with the **X**, a **swipe down** from the top of
  its content, a **swipe left**, Escape, a tap outside, or the system Back (any change of the address closes it too), and the peek has no Back arrow, so Back
  and Back never disagree (#740). **Edit** inside the peek leaves it for the form (Back from there goes to the
  exercise's page); **Delete** closes it. The peek is `src/ui/Peek`, and the shell provides it to every screen
  (`useExercisePeek`), because a feature may not import the library. The same pattern, a peek where a detail would
  lose the person's place, is for later issues.
- **One item is current.** An exercise's page reached from Train's Edit keeps Train highlighted on the bar and rail. The sidebar lists Exercises itself, so from 1024 px only Exercises is current (one `aria-current="page"`). Reason: the page you are on beats the route you took (WCAG 2.4.8, 3.2.3).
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
- **Overlays close on the system Back** (Android's button, the browser's Back): a sheet, a dialog or the AI coach over
  the screen closes first and the screen stays (`useBackToClose`). On the unsaved-changes dialog, Back is Keep
  editing. While a logged set is being edited on Train, Back is Cancel. One exception: a link followed from inside an
  overlay (an answer that opens a day, or a tab while editing a set) leaves the overlay's history layer behind, so Back from the new screen takes one extra press that shows the old screen
  again before it goes up.
- **Edit screens** (`…/edit`, `new`) keep Cancel and Save in the action row; Cancel and Back both go to the parent. Cancel steps back in history when the parent is the entry before the form (`CancelLink`), so the system Back never reopens a cancelled form.

### How the shell draws Back while features are rebuilt

- The shell computes Back from the route's `parent` (`src/app/shell/navModel.ts`, `backFor`) and hides it on a
  destination and, from 1024 px, on a sidebar item. A screen rebuilt on `TitleBar` sets `titled: true` on its route and
  shows Back from `RouteContext.back`.
- A route without `titled` gets a Back bar from the shell (an icon button named "Back") above its screen, so Back works
  and looks the same everywhere; such a screen must not draw its own link to the parent beside it. Every route is
  titled today.
- The sidebar groups (*You*, *Training*, *App*) are labelled lists, not headings, so the page's own `h1` stays the
  first heading of the document. At 1024 px and up `#/more` paints nothing while it redirects to `#/profile`.
- GitHub sync opens its own screen, `#/more/sync` (the connect step while sync is not connected, #761), with a count on its row while a file needs a
  choice. Settings keeps one row that opens it, so a person who looks there still finds it.

## Dead ends and duplicate paths

| Today (evidence) | Decision | Reason |
|---|---|---|
| Past days open inside Train with "Back to today's workout" (`Workout.tsx:319`) | The calendar opens past days at `#/history/:day`; Back goes to Results | One place for the past, and Train only ever shows today |
| Settings at `#/profile/settings` but opened from the menu (`Shell.tsx:31`) | `#/more/settings`, old link redirects | The route matches where you find it |
| Leaving the sample data means "Change data folder" (`SettingsScreen.tsx`) | While on sample data, Settings shows **Reset sample data** and **Stop using sample data** (confirm, then Welcome) | Says what it does; no folder talk for a demo |
| A planned day not done shows "planned · 0/2" with nothing to do (`HistoryScreen.tsx`) | It shows **Not done** and offers **Log it now**; no Bump button (see [train.md](train.md#bump-dont-skip-29-no-bump-button)) | Gives the row an action |
| Sync status only inside Settings (the old `SyncCard.tsx`) | A GitHub sync row in More (and in the sidebar) opens `#/more/sync`, with a count when a file needs a choice | A conflict that waits on you must be findable |
| Two ways to log a set on another day: day picker in Train and Quick add | Keep both: Quick add is for a single set on any day; the past day in Results is for a whole session | Different jobs; the day picker in Train goes away |
