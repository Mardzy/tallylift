import type { PlanIssue } from '../../../lib/templates';

/** Every visible or announced word of the plan editor. */
export const strings = {
  nameLabel: 'Session name',
  slotsHeading: 'Exercises',
  setsLabel: 'Sets',
  setsLess: ({ exercise }: { exercise: string }) => `Fewer sets of ${exercise}`,
  setsMore: ({ exercise }: { exercise: string }) => `More sets of ${exercise}`,
  repsLabel: 'Reps',
  repsInvalid: 'Reps like 8 or 8-12',
  moveUp: ({ exercise }: { exercise: string }) => `Move ${exercise} up`,
  moveDown: ({ exercise }: { exercise: string }) => `Move ${exercise} down`,
  remove: ({ exercise }: { exercise: string }) => `Remove ${exercise}`,
  startsAt: ({ amount, unit }: { amount: number; unit: string }) => `Starts at about ${amount} ${unit}`,
  bodyweight: 'Bodyweight',
  addLabel: 'Add an exercise',
  addPlaceholder: 'Choose an exercise',
  removeTitle: ({ exercise }: { exercise: string }) => `Remove ${exercise}?`,
  removeText: 'It leaves this session. The rest of the plan stays as it is.',
  removeCancel: 'Cancel',
  removeConfirm: 'Remove',
  rotationHeading: 'Rotation',
  rotationPosition: ({ position }: { position: number }) => `Position ${position}`,
  rotationMoveUp: ({ name, position }: { name: string; position: number }) => `Move ${name}, position ${position}, up`,
  rotationMoveDown: ({ name, position }: { name: string; position: number }) =>
    `Move ${name}, position ${position}, down`,
  rotationRemove: ({ name, position }: { name: string; position: number }) =>
    `Remove ${name}, position ${position}, from the rotation`,
  rotationAddLabel: 'Add a session to the rotation',
  rotationAddPlaceholder: 'Choose a session',
  rotationRemoveTitle: ({ name }: { name: string }) => `Remove ${name} from the rotation?`,
  rotationRemoveText: 'The session stays in the plan. It just stops coming up in the rotation.',
  rotationUnknownPosition: ({ position }: { position: number }) => `Position ${position}, not a session of this plan`,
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
