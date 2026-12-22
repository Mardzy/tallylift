export const draftStrings = {
  draft: 'Unfinished split',
  title: 'Continue setting up your split',
  text: ({ n, of }: { n: number; of: number }) => `You stopped at step ${n} of ${of}. Everything you chose is saved.`,
  continue: 'Continue',
  discard: 'Discard draft',
  cancel: 'Cancel',
  discardTitle: 'Discard this draft?',
  discardText: 'The split you were building is thrown away. Your data is not changed.',
  discardConfirm: 'Discard',
} as const;
