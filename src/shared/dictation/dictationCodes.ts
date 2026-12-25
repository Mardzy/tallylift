/** Why dictation stopped without text. The Kotlin plugin (plugins/speech) rejects with exactly these strings. */
export const DICTATION_ERROR_CODES = [
  'ERR_PERMISSION_DENIED',
  'ERR_NO_SPEECH',
  'ERR_NETWORK',
  'ERR_UNAVAILABLE',
  'ERR_BUSY',
  'ERR_AUDIO',
  'ERR_UNKNOWN',
] as const;

export type DictationErrorCode = (typeof DICTATION_ERROR_CODES)[number];

/** `ERR_CANCELLED` is the person's own cancel, not an error to show. Anything unknown becomes `ERR_UNKNOWN`. */
export function dictationErrorCode(reason: unknown): DictationErrorCode | 'ERR_CANCELLED' {
  const code = typeof reason === 'string' ? reason : reason instanceof Error ? reason.message : '';
  if (code === 'ERR_CANCELLED') return code;
  return DICTATION_ERROR_CODES.find(known => known === code) ?? 'ERR_UNKNOWN';
}
