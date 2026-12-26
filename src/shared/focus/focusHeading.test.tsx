import { afterEach, describe, expect, it } from 'vitest';
import { focusHeading } from './focusHeading';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusHeading', () => {
  it("focuses the screen's h1, not one in a dialog", () => {
    document.body.innerHTML = '<div role="dialog"><h1>Over</h1></div><h1>Screen</h1>';
    expect(focusHeading()).toBe(true);
    expect(document.activeElement?.textContent).toBe('Screen');
  });

  it('says false while there is no heading', () => {
    expect(focusHeading()).toBe(false);
  });
});
