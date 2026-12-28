// Which exercise is open and which are marked done by hand, per day (#198). Saved on the device.
import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import {
  readDoneByHand,
  readOpenExercise,
  writeDoneByHand,
  writeOpenExercise,
} from '../../shared/storage/useTrainProgressStore';
import { useBackToClose } from '../../ui/useBackToClose';
import { isDone } from './entry';

interface Progress {
  date: string | null;
  manual: string[];
  selected: string | null;
  /** `selected` came from what was saved, not from a tap this visit. */
  restored: boolean;
}

const load = (date: string | null): Progress => ({
  date,
  manual: date ? readDoneByHand(date) : [],
  selected: date ? readOpenExercise(date) : null,
  restored: true,
});

export function useTrainProgressState(date: string | null, rows: SessionRow[]) {
  const [progress, setProgress] = React.useState<Progress>(() => load(date));
  const [editing, setEditing] = React.useState<number | null>(null);
  /** The warm-up entry, when it is open (#971): a new warm-up set, or the number of the one being edited. */
  const [warmup, setWarmup] = React.useState<number | 'new' | null>(null);
  /** The exercise the person just opened (Next, a tap in the list): its card is scrolled into view (#605). */
  const [revealing, setRevealing] = React.useState<string | null>(null);
  // A new day starts from what was saved for it (adjusting state while rendering, not in an effect).
  if (progress.date !== date) {
    setProgress(load(date));
    setEditing(null);
    setWarmup(null);
    setRevealing(null);
  }
  const { manual, selected, restored } = progress;
  const cancelEdit = () => {
    setEditing(null);
    setWarmup(null);
  };
  // Back while a set is being edited ends the edit, like Cancel (#984).
  useBackToClose(editing !== null || warmup !== null, cancelEdit);

  // A saved exercise that is already complete is not reopened on return: the next one opens instead.
  const chosen = rows.find(r => r.id === selected);
  const kept = chosen && !(restored && isDone(chosen, manual)) ? chosen : undefined;
  const row = kept ?? rows.find(r => !isDone(r, manual)) ?? rows[0];
  // The exercise the list shows expanded. With every exercise finished and nothing opened this visit, none is.
  const openId = kept?.id ?? rows.find(r => !isDone(r, manual))?.id ?? (restored ? null : (rows[0]?.id ?? null));
  const next = row ? rows.find(r => r.id !== row.id && !isDone(r, manual)) : undefined;

  /** Stay on `id`, without ending an edit: a failed edit must stay an edit so a retry updates the set. */
  const select = (id: string) => {
    setProgress(p => ({ ...p, selected: id, restored: false }));
    if (date) writeOpenExercise(date, id);
  };
  const setManual = (list: string[]) => {
    setProgress(p => ({ ...p, manual: list }));
    if (date) writeDoneByHand(date, list);
  };

  return {
    row,
    openId,
    next,
    editing,
    warmup,
    revealing,
    setIndex: editing ?? row?.did?.length ?? 0,
    doneCount: rows.filter(r => isDone(r, manual)).length,
    isRowDone: (r: SessionRow) => isDone(r, manual),
    isManualDone: (r: SessionRow) => manual.includes(r.id),
    select,
    open: (id: string) => {
      select(id);
      cancelEdit();
      setRevealing(id);
    },
    startEdit: (index: number) => {
      setWarmup(null);
      setEditing(index);
    },
    startWarmup: (at: number | 'new') => {
      if (!row) return;
      select(row.id);
      setEditing(null);
      setWarmup(at);
    },
    cancelEdit,
    markDone: () => {
      if (!row) return;
      select(row.id);
      setManual([...manual, row.id]);
    },
    reopen: () => {
      if (row) setManual(manual.filter(x => x !== row.id));
    },
  };
}
