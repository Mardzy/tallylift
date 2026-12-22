import type { ModelId } from './useCoachStore';

/** What each model is called on screen: one table, so the chat and the AI coach settings cannot drift apart. */
export const MODEL_NAMES: Record<ModelId, string> = {
  'claude-opus-5-5': 'Opus 5.5',
  'claude-sonnet-5-5': 'Sonnet 5.5',
  'claude-haiku-5-5': 'Haiku 5.5',
};
