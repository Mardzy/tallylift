// What the AI coach is told about a refused plan change (#625). `already_exists` covers several causes, told apart by
// `detail.reason` (lib/commands/plans.ts); the model needs each one in plain words so it does not word them oddly.
// Descriptions are for the model, never shown to the person. The plan tools (not registered yet: #570 and the
// agent-tool issue that follows) will append `PLAN_REASONS` to theirs.
export const PLAN_REASONS =
  'already_exists carries detail.reason. taken: that date already has a day with sets, a plan, or only notes, so nothing was planned there. ' +
  'has_sets: sets are logged on that day, so its plan cannot be moved or removed. ' +
  'has_other: the day has warm-up sets, activities or notes written on it; they belong to that date, so its plan stays on it: ' +
  'tell the person it cannot be moved, and offer to plan the session on the new date instead. ' +
  'A day with activities (a run, a class), with or without notes, and no sets or plan takes plan_session: they are kept.';
