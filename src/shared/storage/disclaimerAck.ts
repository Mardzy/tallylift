// What the person agreed to on the welcome screen, kept on the device: the disclaimer version and when.
// Bump DISCLAIMER_VERSION when the wording changes in a way that needs a new agreement.

export const DISCLAIMER_VERSION = 2;
export const DISCLAIMER_KEY = 'tallylift.disclaimer';

export interface DisclaimerAck {
  version: number;
  /** ISO time of the agreement. */
  at: string;
}

/** The saved agreement, or null when there is none or it is unreadable. */
export function readDisclaimerAck(): DisclaimerAck | null {
  // eslint-disable-next-line tallylift/state-in-state-hooks -- a bad saved value must read as "not agreed"; this file is storage plumbing, not a screen
  try {
    const raw = localStorage.getItem(DISCLAIMER_KEY);
    const saved = raw === null ? null : (JSON.parse(raw) as Partial<DisclaimerAck> | null);
    return saved && typeof saved.version === 'number' && typeof saved.at === 'string'
      ? { version: saved.version, at: saved.at }
      : null;
  } catch {
    return null;
  }
}

/** Remember that the current disclaimer was agreed to now. Storage that is full or blocked must not stop Get started. */
export function recordDisclaimerAck(now: Date = new Date()): void {
  const ack: DisclaimerAck = { version: DISCLAIMER_VERSION, at: now.toISOString() };
  // eslint-disable-next-line tallylift/state-in-state-hooks -- Get started must work even when storage is full or blocked; this file is storage plumbing, not a screen
  try {
    localStorage.setItem(DISCLAIMER_KEY, JSON.stringify(ack));
  } catch {
    // Not remembered; the welcome screen shows the notice again next time.
  }
}
