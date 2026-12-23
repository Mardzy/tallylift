/** The screen stories' "now": the sample data's planned day, the same as `e2e/visual/screens.visual.ts`. */
export const SCREEN_NOW = '2026-12-11T09:00:00';

const RealDate = Date;
let holders = 0;

/**
 * Freeze `new Date()` and `Date.now()` at `iso`; a date made from arguments (`new Date(2026, 11, 14)`, a string, a
 * number) is unchanged. Returns the undo. Calls are counted, so StrictMode's mount, unmount, mount leaves the clock
 * frozen, and the real `Date` comes back only when the last holder lets go.
 */
export function freezeClock(iso: string = SCREEN_NOW): () => void {
  const frozen = new RealDate(iso).getTime();
  class FrozenDate extends RealDate {
    constructor(...args: unknown[]) {
      // Every overload (year, month, day, ...) goes through to Date, so only the argument-less form is frozen.
      if (args.length === 0) super(frozen);
      else super(...(args as [number, number]));
    }
    static override now() {
      return frozen;
    }
  }
  holders++;
  // A bare `Date()` (no `new`) returns the time as a string; a class cannot be called, so a Proxy answers it.
  const callable = new Proxy(FrozenDate, { apply: () => new RealDate(frozen).toString() });
  globalThis.Date = callable as DateConstructor;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--holders === 0) globalThis.Date = RealDate;
  };
}
