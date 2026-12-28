// Supersets on today's workout (#971): "Superset with next" and "Remove from superset" change the day's plan only,
// through the same one-write-at-a-time queue as the sets, and a logged set leads on to the partner.
import type { SupersetChange } from '../../../lib/plan-edit';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { supersetTurn } from './superset';

interface Inputs {
  store: WritableStore;
  date: string | null;
  row: SessionRow | undefined;
  run: (job: (athlete: string) => Promise<unknown>, after: () => void) => Promise<boolean>;
  rows: SessionRow[];
  isRowDone: (row: SessionRow) => boolean;
  open: (id: string) => void;
}

export function useSupersetWritesState({ store, date, row, run, rows, isRowDone, open }: Inputs) {
  /** After a set of `exercise`: opens its partner and says whether to rest now. Undefined outside a superset. */
  const turnAfter = (exercise: string): boolean | undefined => {
    const turn = supersetTurn(rows, exercise, isRowDone);
    if (turn) open(turn.row.id);
    return turn?.rest;
  };
  const setSuperset = (change: SupersetChange) => {
    if (!date || !row) return Promise.resolve(false);
    // Nothing to do afterwards: the day is read again.
    return run(
      a => store.editPlanSuperset(a, date, row.id, change),
      () => undefined,
    );
  };
  return { setSuperset, turnAfter };
}
