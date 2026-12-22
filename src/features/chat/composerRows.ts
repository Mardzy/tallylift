/** The most lines the field grows to before it scrolls. */
export const COMPOSER_MAX_ROWS = 5;

/** How many rows the field shows for `draft`: one per line typed, at least one and at most five. */
export function composerRows(draft: string): number {
  const lines = draft.split('\n').length;
  return Math.min(Math.max(lines, 1), COMPOSER_MAX_ROWS);
}

/** A keydown that sends: plain Enter, not Shift+Enter and not the Enter that confirms an IME candidate. */
export function isSendKey(e: { key: string; shiftKey: boolean; isComposing?: boolean }): boolean {
  if (e.key !== 'Enter' || e.shiftKey) return false;
  return !e.isComposing;
}
