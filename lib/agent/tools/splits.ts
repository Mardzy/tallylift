// The AI coach's tools for splits, sessions and the rotation (#123). Every one changes the split's structure, so
// every one is `confirm`: it runs only when the person taps Apply. Deleting a saved split is also destructive, so
// its card is in the danger style. Descriptions are for the model, never shown to the person.
import {
  activateSplit,
  createSplit,
  deleteSession,
  deleteSplit,
  duplicateSplit,
  moveSession,
  pauseSplit,
  renameSplit,
  setRotation,
  upsertSession,
} from '../../commands/splits.ts';
import { writeTool, type WriteTool } from './write.ts';

const NAMES =
  'Names are matched exactly (any case) against the split; on not_found or ambiguous, pick from detail.candidates or ask.';

export const upsertSessionTool = writeTool(upsertSession, {
  tier: 'confirm',
  description:
    'Add a session to the active split (leave out `session`), or change one (`session` = its current name): its ' +
    'name, description, or exercises. `exercises`, when given, replaces all of them in order; sets and reps are ' +
    'the targets, e.g. 3 sets of 8 to 12 reps. Does not change the rotation: call set_rotation for that (after a ' +
    'rename, oldInRotation says the rotation still names the old name). ' +
    NAMES,
});

export const deleteSessionTool = writeTool(deleteSession, {
  tier: 'confirm',
  description:
    'Remove a session from the active split. Logged history is kept. The rotation is not changed: if the result ' +
    'says inRotation, offer set_rotation without it. ' +
    NAMES,
});

export const moveSessionTool = writeTool(moveSession, {
  tier: 'confirm',
  description: 'Move a session one place up (delta -1) or down (delta 1) in the split’s list of sessions. ' + NAMES,
});

export const setRotationTool = writeTool(setRotation, {
  tier: 'confirm',
  description:
    'Set the order the active split’s sessions come round in, as the full list of session names. A session may ' +
    'appear more than once. ' +
    NAMES,
});

export const renameSplitTool = writeTool(renameSplit, {
  tier: 'confirm',
  description: 'Rename the active split and, if given, change its description (left out: kept).',
});

export const createSplitTool = writeTool(createSplit, {
  tier: 'confirm',
  description:
    'Build and start a new split: its sessions with exercises (sets, reps range, starting load in the person’s ' +
    'units, 0 for bodyweight) and the rotation. The current split is kept in the saved splits. Today gets the ' +
    'first session in the rotation unless a set is already logged today. ' +
    NAMES,
});

export const activateSplitTool = writeTool(activateSplit, {
  tier: 'confirm',
  description:
    'Make a saved split the active one (the current one moves to the saved splits), or resume the paused or ended ' +
    'active split by naming it. ' +
    NAMES,
});

export const duplicateSplitTool = writeTool(duplicateSplit, {
  tier: 'confirm',
  description: 'Copy a saved split; the copy is saved, paused, as "<name> copy". ' + NAMES,
});

export const pauseSplitTool = writeTool(pauseSplit, {
  tier: 'confirm',
  description: 'Pause or end the active split: Train stops following it, history is kept. activate_split resumes it.',
});

export const deleteSplitTool = writeTool(deleteSplit, {
  tier: 'confirm',
  destructive: true,
  description: 'Delete a saved split (not the active one). Logged history is kept. ' + NAMES,
});

export const SPLIT_TOOLS: WriteTool[] = [
  upsertSessionTool,
  deleteSessionTool,
  moveSessionTool,
  setRotationTool,
  renameSplitTool,
  createSplitTool,
  activateSplitTool,
  duplicateSplitTool,
  pauseSplitTool,
  deleteSplitTool,
];
