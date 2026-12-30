import type { UnusualEntry } from '../../../lib/unusual-entry';

/** English text for the "are you sure?" step before a very high weight or rep count is saved. */
export const unusualStrings = {
  title: 'Are you sure?',
  text: ({ kind, set }: { kind: UnusualEntry; set: string }) =>
    `${set} is ${kind === 'load' ? 'a very heavy weight' : kind === 'reps' ? 'a lot of reps' : 'a very heavy weight and a lot of reps'}. It will be saved exactly as typed.`,
  confirm: 'Save as typed',
  cancel: 'Go back',
};
