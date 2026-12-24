// What the AI coach is told about a refused plan change (#625). `already_exists` covers several causes, told apart by
// `detail.reason` (lib/commands/plans.ts); the model needs each one in plain words so it does not word them oddly.
// Descriptions are for the model, never shown to the person. The plan tools append `PLAN_REASONS` to theirs.
export const PLAN_REASONS =
  'already_exists carries detail.reason. taken: that date already has a day with sets, notes or a plan, so nothing was planned there. ' +
  'has_sets: sets are logged on that day, so its plan cannot be moved or removed. ' +
  'has_other: the day has activities or notes written on it; they belong to that date, so its plan stays on it: ' +
  'tell the person it cannot be moved, and offer to plan the session on the new date instead. ' +
  'On a day with only activities (a run, a class) plan_session works: they are kept.';
