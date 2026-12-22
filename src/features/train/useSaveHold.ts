// Keeps the Log set button off after a save until the day has been read again (#198).
import * as React from 'react';

const HOLD_MS = 3000;
const COOLDOWN_MS = 400;

/**
 * Until the day has been read again the entry still shows the old set number, so a tap would log the same set twice.
 * `holdUntilRead()` holds the buttons until `shown` (the day as read) changes, for at most 3 s, and for a moment
 * after that, when a second tap would land on the next set's button.
 */
export function useSaveHold(shown: object | undefined) {
  const [cooldown, setCooldown] = React.useState(false);
  const [shownAtSave, setShownAtSave] = React.useState<object | null>(null);

  React.useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown(false), COOLDOWN_MS);
    return () => clearTimeout(t);
  }, [cooldown]);
  React.useEffect(() => {
    if (!shownAtSave) return;
    const t = setTimeout(() => setShownAtSave(null), HOLD_MS);
    return () => clearTimeout(t);
  }, [shownAtSave]);

  return {
    hold: cooldown || (shownAtSave !== null && shownAtSave === shown),
    holdUntilRead: () => {
      setCooldown(true);
      setShownAtSave(shown ?? null);
    },
  };
}
