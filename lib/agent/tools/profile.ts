// The AI coach's tools for bodyweight, measurements and profile details (#122), over lib/commands/profile.ts.
// Adding or changing an entry or a detail applies at once with Undo; deleting an entry waits for Apply
// (docs/design/flows/coach.md). Descriptions are for the model, never shown to the person.
import { addBodyweight, addMeasurement, deleteEntry, editEntry, editProfile } from '../../commands/profile.ts';
import { writeTool } from './write.ts';

const UNITS =
  "Numbers are in the person's units, as they typed them: kg or lb for weight, cm or inches for height and " +
  'measurements. Dates are yyyy-mm-dd and not in the future.';

const MEASURES =
  'Measurement names: neck, shoulders, chest, waist, hips, armLeft, armRight (upper arms), thighLeft, thighRight, calf.';

export const addBodyweightTool = writeTool(addBodyweight, {
  tier: 'apply',
  description: `Add a bodyweight entry for a day that has none (already_exists: use edit_entry). ${UNITS}`,
});

export const addMeasurementTool = writeTool(addMeasurement, {
  tier: 'apply',
  description: `Add body measurements for a day that has none (already_exists: use edit_entry). ${MEASURES} ${UNITS}`,
});

export const editProfileTool = writeTool(editProfile, {
  tier: 'apply',
  description:
    'Change profile details: birth date, height (total inches in imperial), goals (the whole list, one goal per ' +
    `item). Leave out what doesn't change; null clears a detail. ${UNITS}`,
});

export const editEntryTool = writeTool(editEntry, {
  tier: 'apply',
  description:
    'Change an existing bodyweight entry (kind bodyweight, `value`) or measurements entry (kind measurements, ' +
    `\`values\`: only the ones that change) on a day. ${MEASURES} ${UNITS}`,
});

export const deleteEntryTool = writeTool(deleteEntry, {
  tier: 'confirm',
  destructive: true,
  description: 'Delete the bodyweight or measurements entry on a day. The person confirms it first.',
});

export const PROFILE_TOOLS = [addBodyweightTool, addMeasurementTool, editProfileTool, editEntryTool, deleteEntryTool];
