# Exercises: behaviour decisions

Feature spec for the exercise library (#52, #89), part of the restyle spec ([README.md](README.md)); the shared rules there apply.

## Exercise filters

**One Filter button opens a sheet (a dialog from 600 px) with the filter groups; active filters show as dismissible
tags under the search box** (Fluent `TagGroup`). Reason: a sheet holds any number of values and longer translations,
and tags show at a glance what is filtered.

## Exercise detail

The detail (#211) is a titled page at `#/exercises/:id`: Back to the list and Edit in the title bar, then Details,
Instructions and form cues, References and form links (open in a new tab), Your history (best set and the five newest
days) and Top set over time, then Archive or Restore and Delete.

From a workout the same content opens in a peek over it instead of as this page: see
[navigation.md](navigation.md) (#739).

- **Archive and Delete both ask first** with a `ConfirmDialog`; Delete's is the danger style. Both then show an Undo
  toast that writes the exercise back as it was. **Restore doesn't ask**: it undoes nothing that matters.
- **Delete is only for an exercise you made that is in no plan or log.** A built-in exercise, or a custom one used on
  any day, keeps Delete off, and a line under the buttons says which, with the number of days. Archive is the way to
  hide those. Deleting returns to the list.
- **The chart needs two logged days**; with fewer it says how to get a trend instead of drawing a single dot.
- An unknown id shows "No such exercise" with a link to the list. The title bar's Back is absent when the shell shows
  none (from 1024 px the list is beside the detail, which has its own h2 and Edit).
- The best set is the heaviest top set, then the most reps; bodyweight loads count their extra weight (`BW+10` is 10).

