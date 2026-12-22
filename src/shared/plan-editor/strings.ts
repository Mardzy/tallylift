import type { PlanIssue } from '../../../lib/templates';

/** Every visible or announced word of the plan editor. */
export const strings = {
  nameLabel: 'Session name',
  slotsHeading: 'Exercises',
  slotTitle: ({ exercise }: { exercise: string }) => exercise,
  setsLabel: 'Sets',
  setsLess: ({ exercise }: { exercise: string }) => `Fewer sets of ${exercise}`,
  setsMore: ({ exercise }: { exercise: string }) => `More sets of ${exercise}`,
  repsLabel: 'Reps',
  repsInvalid: 'Reps like 8 or 8-12',
  moveUp: ({ exercise }: { exercise: string }) => `Move ${exercise} up`,
  moveDown: ({ exercise }: { exercise: string }) => `Move ${exercise} down`,
  remove: ({ exercise }: { exercise: string }) => `Remove ${exercise}`,
  addLabel: 'Add an exercise',
  addPlaceholder: 'Choose an exercise',
  removeTitle: ({ exercise }: { exercise: string }) => `Remove ${exercise}?`,
  removeText: 'It leaves this session. The rest of the plan stays as it is.',
  removeCancel: 'Cancel',
  removeConfirm: 'Remove',
  /** Plain text for a plan problem, with the names it needs. `lib/` returns the codes. */
  issue: (issue: PlanIssue): string => {
    switch (issue.code) {
      case 'session-name-missing':
        return 'Every session needs a name';
      case 'session-name-invalid':
        return `"${issue.params.name}": a name can't contain | # → or line breaks`;
      case 'session-name-duplicate':
        return `Two sessions are called "${issue.params.name}"`;
      case 'session-empty':
        return `${issue.params.name || 'A session'} has no exercises yet`;
      case 'slot-exercise-missing':
        return `${issue.params.name || 'A session'}: every slot needs an exercise`;
      case 'sets-out-of-range':
        return `${issue.params.name}: sets must be 1 to 10`;
      case 'rotation-empty':
        return 'The rotation is empty: add at least one session to it';
      case 'rotation-unknown-session':
        return 'The rotation names a session that does not exist';
    }
  },
};
