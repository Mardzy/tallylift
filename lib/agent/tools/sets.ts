// The AI coach's tools for sets and days (#121), over the commands in lib/commands/sets.ts.
//
// Tiers (docs/design/flows/coach.md): logging and changing a set and starting the due session apply at once with
// Undo; deleting a set and doing a different session today wait for Apply. Descriptions are for the model only.
import { deleteSet, editSet, logSets, startSession, swapSession } from '../../commands/sets.ts';
import { writeTool } from './write.ts';

const UNITS =
  'Loads are in the person\'s units (kg or lb, as set in the app). For bodyweight sets set "bodyweight": true and give only what is added (+) or taken off (-, assisted), or no load for plain bodyweight.';
const DATE = 'date: yyyy-mm-dd, today when left out.';
const WHICH =
  'Name the exercise you last logged in this conversation when the person does not name one; left out, it is the first exercise in that day\'s workout with sets left. "set" counts from 1. Pass "expected" (the set as you last saw it) when you know it, so a set changed elsewhere is not overwritten.';

/** The numbers the person must have typed for an edit to apply: only the new load and reps, not which set it is. */
const newNumbers = (input: unknown): number[] => {
  const { load, reps } = input as { load?: number; reps?: number };
  return [load, reps].filter((n): n is number => typeof n === 'number');
};

export const logSetsTool = writeTool(logSets, {
  tier: 'apply',
  description: `Log one or more sets of one exercise, in order. With no exercise named, the sets go to the first exercise in that day's workout with sets left; if there is none, ask which exercise. An exercise must already exist: on not_found or ambiguous, ask, never invent one. A date after today is refused (invalid_input at date): check the date with the person. ${UNITS} ${DATE}`,
});

export const editSetTool = writeTool(editSet, {
  tier: 'apply',
  description: `Change a logged set's load or reps; give only what changes. ${WHICH} ${UNITS} ${DATE}`,
  numbers: newNumbers,
});

export const deleteSetTool = writeTool(deleteSet, {
  tier: 'confirm',
  destructive: true,
  description: `Delete a logged set (the person confirms first). ${WHICH} ${DATE}`,
});

export const startSessionTool = writeTool(startSession, {
  tier: 'apply',
  description: `Start the session the split has due, as Train's Start does. Only the due one: for any other session use swap_session. already_exists means that day (or an earlier unfinished one) already has a workout. Today, when the nearest plan ahead is for this session, that plan moves to today (movedFrom): say so. ${DATE}`,
});

export const swapSessionTool = writeTool(swapSession, {
  tier: 'confirm',
  description: `Do a different session of the split on a day (the person confirms first). The rotation is not changed: the due session stays next up. Refused with already_exists once a set is logged that day; then suggest logging a workout instead. There is no skip: to skip the due session, offer this. Today, choosing the session of the nearest plan ahead moves that plan to today (movedFrom): say so. ${DATE}`,
});

export const SET_TOOLS = [logSetsTool, editSetTool, deleteSetTool, startSessionTool, swapSessionTool];
