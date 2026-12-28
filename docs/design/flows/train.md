# Train: behaviour decisions

Feature spec for Train (#49, #86), part of the restyle spec ([README.md](README.md)); the shared rules there apply.

## Bump, don't skip (#29): no Bump button

**The rule is automatic; there is no manual Bump control anywhere.** Reason: under #29 a session done out of turn
already pushes the due one back, so a missed session simply stays next up; a button would offer a second way to do
what the rule already does.

- Train's Up next card says which session is next; after a different session, it is the one that was due.
- A planned day not done shows **Not done** in Results with **Log it now**, and the session stays next up. Today's (or a later) untouched day reads **Planned** instead, since the day is not over (#756).
- **The rule has a short memory.** Keep the session that is due and a set of sessions done out of turn since it
  became due; at the start the due session is the rotation's first. Doing the due session moves "due" to the next session in the rotation, passing over any in that set,
  and then empties the set. Doing another rotation session adds it to the set. Anything outside the rotation changes
  nothing. Reason: an out-of-turn session counts only until the due one is done, so repeats months ago can't change
  today's Next up (a queue that remembers every session did, on a real three-month log).
- The rule lives in the plan engine (`lib/active.ts`) and is documented in the Rotation section of
  `lib/store/CONTRACT.md`. The coach plugin picks its next session by its own rule, which TallyLift does not change,
  so the app and the coach can differ after a swap.

## Rest timer

**A count-up timer starts when a set is logged and shows in the entry, next to the next set: "Rest 1:24".** It resets
on the next Log set, stops when the exercise is done, and is not saved. No countdown, sound or notification for now.
Reason: it needs no data-format change, no permission prompt and no background work on Android, and a count-up is
right whatever the program's rest is.

- It lives in the Train state hook, in memory: a reload drops it. Reason: no new store for a value that is only useful
  for two minutes.
- It respects `prefers-reduced-motion` (no ticking animation; the number still updates).
- Countdown with an alert, from the program's rest, is a later issue if wanted.

## Supersets (#971)

**Exercises in a superset are bracketed under "Superset A". A logged set opens the partner, and the rest timer starts
only when the round is over.** Reason: the point of a superset is no rest between its two exercises.

- "Superset with next" and "Remove from superset" under the open exercise change today only. The split editor's switch
  of the same name makes it part of the session.
- When the partner is finished, the remaining sets behave as for an exercise on its own.
- The format is a tag in the plan line's note: [CONTRACT.md](../../../lib/store/CONTRACT.md#supersets).

## Calendar (#874)

**The calendar icon on Train opens a month view at `#/today/calendar`, in every Train state.** It replaces the week
strip. Reason: planning ahead (#873) needs days after today, and one screen for past and coming days beats two.

- The week starts on Monday. A filled mark is a session with sets logged, a dashed mark is a planned one and a dot is
  an activity, so no mark depends on colour alone.
- The selected day is shown under the month, beside it from 1024 px. Today opens Train, a past day opens in Results; a
  plan ahead is shown and opens nothing.
- **Planning starts from a day (#875).** A day from today on with no session lists the split's sessions, the next in
  rotation marked: one tap plans it, with Undo. A planned day offers Change session, Change day and Remove plan. Add
  activity opens with the day filled in. These replace Train's Plan a session and Upcoming plans menu rows, so planning
  also works on a day with no workout open.
- **Plan several weeks (#877)** starts on the selected day: training days, 2 or 4 weeks and the first session (the one
  after the last plan, else the next in rotation). The preview and the button say how many sessions it adds. Days that
  already have something are left alone, and one Undo takes back only what the run wrote and nothing changed since.
- A missed or skipped day keeps the dashed mark; its name and the day panel say "Not done".
- An activity opens its day in Results, today's too, because Train does not list activities.
