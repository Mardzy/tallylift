// How Train treats supersets (#971): which rows are drawn together, and where a logged set leads. Pure.
import type { SessionRow } from '../../../lib/types';

export interface RowGroup {
  /** The first row's id; stable React key. */
  key: string;
  /** The superset's letter; absent for an exercise on its own. */
  superset?: string;
  rows: SessionRow[];
}

/** The rows in order, neighbours of one superset drawn together. */
export function groupRows(rows: SessionRow[]): RowGroup[] {
  const groups: RowGroup[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (row.superset && last?.superset === row.superset) last.rows.push(row);
    else groups.push({ key: row.id, ...(row.superset && { superset: row.superset }), rows: [row] });
  }
  return groups;
}

export interface Turn {
  /** The exercise to go to. */
  row: SessionRow;
  /** True once the round is over (back at an earlier exercise of the group): that is when the rest starts. */
  rest: boolean;
}

/**
 * Where to go after a set of `id` is logged: the next unfinished exercise of its superset, round and round. Null when
 * it is in none or every other one is finished, so the rest runs as for an exercise on its own.
 */
export function supersetTurn(rows: SessionRow[], id: string, isDone: (row: SessionRow) => boolean): Turn | null {
  // The drawn group: neighbours only, as the bracket shows.
  const group = groupRows(rows).find(g => g.superset && g.rows.some(r => r.id === id))?.rows;
  if (!group) return null;
  const at = group.findIndex(r => r.id === id);
  const row = [...group.slice(at + 1), ...group.slice(0, at)].find(r => !isDone(r));
  return row ? { row, rest: group.indexOf(row) < at } : null;
}

/** The entry that takes focus once set `index` of `row` is logged (#768): the next set's, or the partner's. */
export function nextEntry(rows: SessionRow[], row: SessionRow, index: number, isDone: (r: SessionRow) => boolean) {
  const turn = supersetTurn(rows, row.id, isDone);
  return turn ? `${turn.row.id}-${turn.row.did?.length ?? 0}` : `${row.id}-${index + 1}`;
}
