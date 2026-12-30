import * as React from 'react';
import { unusualEntry, type UnusualEntry } from '../../../lib/unusual-entry';

interface Pending {
  kind: UnusualEntry;
  /** The set as the form shows it, "1500 × 5". */
  set: string;
  run: () => void;
}

/**
 * Asks once before a very high weight or rep count is saved. `guard` runs `save` straight away when the set is
 * ordinary; otherwise it holds it until `confirm` (then it runs exactly as typed) or `cancel` (nothing happens, the
 * form keeps what was typed). It never refuses a value.
 */
export function useUnusualConfirm() {
  const [pending, setPending] = React.useState<Pending | null>(null);
  const guard = React.useCallback((entry: { storedLoad: string; reps: string; set: string }, save: () => void) => {
    const kind = unusualEntry(entry.storedLoad, entry.reps);
    if (kind) setPending({ kind, set: entry.set, run: save });
    else save();
  }, []);
  const confirm = React.useCallback(() => {
    setPending(null);
    pending?.run();
  }, [pending]);
  const cancel = React.useCallback(() => setPending(null), []);
  return { asking: pending !== null, kind: pending?.kind ?? 'load', set: pending?.set ?? '', guard, confirm, cancel };
}

export type UnusualConfirm = ReturnType<typeof useUnusualConfirm>;
