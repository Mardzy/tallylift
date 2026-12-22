import { MODEL_NAMES, type ModelId } from '../../shared/coach';

export const strings = {
  title: 'AI coach',
  newConversation: 'New conversation',
  close: 'Close',

  // Composer (#171)
  composerLabel: 'Message the AI coach',
  composerPlaceholder: 'Log a set, ask about your training…',
  send: 'Send',
  stop: 'Stop',
  modelName: (model: ModelId) => MODEL_NAMES[model],
  composerHint: ({ model }: { model: string }) => `${model} · dictate with your keyboard's mic`,
};

// Transcript (#170)
export const transcriptStrings = {
  transcript: 'Conversation',
  working: 'Working…',
};

/** The empty chat (#172). */
export const emptyChatStrings = {
  heading: 'What did you do, or what do you need?',
  confirmRule:
    'Numbers you type are saved straight away, with Undo. Changes to your split and deletes wait for your OK.',
  chipsLabel: 'Try saying',
  chipSets: '50 for 10, then 50 for 7',
  chipWeight: 'Weighed 82.4 this morning',
  chipHistory: 'What did I lift last Push day?',
};

/** The floating button (#130). The text is short so it doesn't crowd the screen; the name is what a screen reader says. */
export const floatingButtonStrings = {
  text: 'AI',
  label: 'AI coach',
};
