/** The flow stories' "now": the sample data's planned day, the same as `e2e/visual/screens.visual.ts`. */
export const FLOW_NOW = '2026-12-11T09:00:00';

const RealDate = Date;

/** Freeze `new Date()` and `Date.now()` at `iso`; a date given an argument is unchanged. Returns the undo. */
export function freezeClock(iso: string = FLOW_NOW): () => void {
  const frozen = new RealDate(iso).getTime();
  class FrozenDate extends RealDate {
    constructor(...args: [] | [string | number | Date]) {
      if (args.length === 0) super(frozen);
      else super(args[0] as string);
    }
    static override now() {
      return frozen;
    }
  }
  globalThis.Date = FrozenDate as DateConstructor;
  return () => {
    globalThis.Date = RealDate;
  };
}
