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
