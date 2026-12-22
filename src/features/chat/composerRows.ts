/** The most lines the field grows to before it scrolls. */
export const COMPOSER_MAX_ROWS = 5;

/** How many rows the field shows for `draft`: one per line typed, at least one and at most five. */
export function composerRows(draft: string): number {
  const lines = draft.split('\n').length;
  return Math.min(Math.max(lines, 1), COMPOSER_MAX_ROWS);
}

/**
 * Rows for a field whose content is `contentHeight` tall (scrollHeight minus padding) with lines `lineHeight` tall,
 * so wrapped text counts. Without usable measurements (no layout yet) it falls back to the typed lines.
 */
export function measuredRows(m: { contentHeight: number; lineHeight: number; draft: string }): number {
  if (!(m.lineHeight > 0) || !(m.contentHeight > 0)) return composerRows(m.draft);
  const rows = Math.round(m.contentHeight / m.lineHeight);
  return Math.min(Math.max(rows, 1), COMPOSER_MAX_ROWS);
}

/** A keydown that sends: plain Enter, not Shift+Enter and not the Enter that confirms an IME candidate. */
export function isSendKey(e: { key: string; shiftKey: boolean; isComposing?: boolean }): boolean {
  if (e.key !== 'Enter' || e.shiftKey) return false;
  return !e.isComposing;
}
