// The AI coach's tools for the exercise list (#124), over lib/commands/exercises.ts. Every one changes the list,
// so every one is `confirm`: it runs only when the person taps Apply. Deleting an exercise is also destructive, so
// its card is in the danger style. Descriptions are for the model, never shown to the person.
import { archiveExercise, deleteExercise, saveExercise } from '../../commands/exercises.ts';
import { writeTool, type WriteTool } from './write.ts';

const NAMES =
  '`exercise` is matched exactly (any case) against each exercise’s log name, display name and aliases; on ' +
  'not_found or ambiguous, pick from detail.candidates or ask.';

export const saveExerciseTool = writeTool(saveExercise, {
  tier: 'confirm',
  description:
    'Add an exercise to the exercise list (leave out `exercise`; give name, equipment, muscle and mechanic), or ' +
    'change one (`exercise` = one of its names; give only what changes). aliases, cues and links, when given, ' +
    'replace the whole list. A rename keeps the old name as an alias and old logs still match. already_exists: ' +
    'that name is taken by detail.candidates[0]. ' +
    NAMES,
});

export const archiveExerciseTool = writeTool(archiveExercise, {
  tier: 'confirm',
  description:
    'Archive an exercise (hidden from pickers, history kept), or restore an archived one with archived false. ' + NAMES,
});

export const deleteExerciseTool = writeTool(deleteExercise, {
  tier: 'confirm',
  destructive: true,
  description:
    'Delete an exercise made in the app that no day plans or logs and no session of any split lists. invalid_input with code built_in or in_use: it ' +
    'can only be archived (offer archive_exercise). ' +
    NAMES,
});

export const EXERCISE_TOOLS: WriteTool[] = [saveExerciseTool, archiveExerciseTool, deleteExerciseTool];
