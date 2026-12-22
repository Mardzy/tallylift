import type { ModelId } from '../../shared/coach';

const MODEL_NAMES: Record<ModelId, string> = {
  'claude-opus-5-5': 'Opus 5.5',
  'claude-sonnet-5-5': 'Sonnet 5.5',
  'claude-haiku-5-5': 'Haiku 5.5',
};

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
