import { describe, expect, it, vi } from 'vitest';
import { openerOf, OPEN_COACH_EVENT, requestOpenCoach } from './openCoach';

describe('requestOpenCoach', () => {
  it('sends the event with the opener, which openerOf reads back', () => {
    const listener = vi.fn();
    window.addEventListener(OPEN_COACH_EVENT, listener);
    const button = document.createElement('button');
    requestOpenCoach(button);
    window.removeEventListener(OPEN_COACH_EVENT, listener);
    expect(listener).toHaveBeenCalledOnce();
    expect(openerOf(listener.mock.calls[0]![0] as Event)).toBe(button);
  });
  it('reads no opener from a plain event', () => {
    expect(openerOf(new Event(OPEN_COACH_EVENT))).toBeNull();
  });
});
