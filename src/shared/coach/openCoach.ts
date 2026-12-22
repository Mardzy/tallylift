/** Train's menu asks the AI coach to open with this event: a feature never imports another feature (Code rule 7). */
export const OPEN_COACH_EVENT = 'tallylift-open-coach';

/** Ask the AI coach to open. `opener` is what Close gives focus back to. */
export function requestOpenCoach(opener: HTMLElement | null): void {
  window.dispatchEvent(new CustomEvent(OPEN_COACH_EVENT, { detail: { opener } }));
}

/** The element that asked, from the event `requestOpenCoach` sent. */
export function openerOf(event: Event): HTMLElement | null {
  const opener = (event as CustomEvent<{ opener?: unknown }>).detail?.opener;
  return opener instanceof HTMLElement ? opener : null;
}
