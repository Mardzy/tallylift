# Changelog

What changed in each TallyLift release, in plain language. The newest release is first. Written from the files in
[change/](change/README.md) when a release is made; shown in the app under More > About > What's new.

## 0.2.0-beta.4 - 2026-12-27

### New

- Cards, section headings and menu icons match the header band design
- Plan, change, move or remove a workout from any day on the calendar
- Starting a planned session early now moves it to today, so it no longer shows again on its planned day
- A new look: screen titles sit on a tinted band, with a green accent in place of red
- Plan two or four weeks of your rotation at once from the calendar
- See what changed in each release under More, About, What's new
- The AI button now stays hidden unless you add an API key; open it once to set up the AI coach or hide it
- A calendar on Train shows a month of your done, planned and activity days

### Fixes

- On Linux, Export my data holds only your training files, and a missing keyring is now named
- A window left open past midnight now logs sets on the new day
- Saving a bodyweight entry without changing it no longer rounds the stored weight
- New app icon, a tally of five, that is no longer cut off on Android and follows themed icons
- Renaming a session in your split no longer makes the one you just did come up next
- Removed another way the app could freeze just after starting on Android
- A plan that cannot move no longer makes later planned sessions creep forward a day each time the app opens
- The AI coach no longer logs sets on a date in the future
- Stopped the app freezing when you tap the tabs soon after it opens on Android
- Double-clicking Export my data now saves one zip, not two
- The AI coach's message box is now one box like the Claude app's, and the coach and bottom sheets no longer run under the phone's status bar, gesture bar or keyboard
- The AI coach button moved into the title bar, so it no longer covers rows at the bottom of screens
- move keyboard focus to the new screen's heading after a tab or link navigation
- Connecting to GitHub no longer keeps an old token message after you fix the repository
- Keep GitHub's now takes the newest copy on GitHub, not the one from when the conflict was found
- The browser tab now names the app and the screen, such as Settings - TallyLift
- A session or split description with lines starting with # or | no longer creates extra sessions
- Session names with commas, brackets, full stops or arrows now stay whole in your rotation
- Splits no longer shows an active split with Pause and End buttons when the data folder has no program
- Renaming a session now renames it in your rotation too, so Next up no longer says it is outside the rotation
- Saving your profile no longer drops fields from a file with Windows line endings, or changes values you did not edit in imperial units
- Sets saved with Quick add now show in the day view, on days with a session and on days without one
- A session planned with four or more sets of an exercise now shows them all, and sets split over lines or blocks are counted once each
- Deleting an exercise your split uses is now blocked, and a workout with an unknown exercise name no longer leaves Train empty
- Long names and links without spaces now wrap instead of making screens scroll sideways
- the split builder now flags a session name with | # → or a line break on the sessions step
