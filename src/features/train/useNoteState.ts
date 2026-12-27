// The note sheet of one exercise or set (#964): what is typed, and the save.
import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { useTrainContext } from './TrainContext';

/** `set`: the 0-based set, or null for the exercise's note. */
export function useNoteState(row: SessionRow, set: number | null) {
  const saveNote = useTrainContext(s => s.train.saveNote);
  const saved = (set === null ? row.notes?.exercise : row.notes?.sets[set]) ?? '';
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState(saved);
  // The note as it was when the sheet opened: a change made elsewhere since then is not overwritten.
  const [shown, setShown] = React.useState(saved);
  const [failed, setFailed] = React.useState(false);
  const saving = React.useRef(false);

  const start = () => {
    setText(saved);
    setShown(saved);
    setFailed(false);
    setOpen(true);
  };
  const save = async () => {
    if (saving.current) return;
    saving.current = true;
    const ok = await saveNote(row.id, set, text, shown);
    saving.current = false;
    if (ok) setOpen(false);
    else setFailed(true);
  };
  return { saved, open, setOpen, text, setText, failed, start, save: () => void save() };
}
