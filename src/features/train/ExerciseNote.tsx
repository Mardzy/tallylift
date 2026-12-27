import { Body1, Caption1, mergeClasses } from '@fluentui/react-components';
import type { SessionRow } from '../../../lib/types';
import { NoteButton } from './NoteButton';
import { strings } from './strings';
import { useExerciseStyles } from './useExerciseStyles.styles';

/** The exercise's note today and last time. A note can be written once a set is logged. */
export function ExerciseNote({ row }: { row: SessionRow }) {
  const c = useExerciseStyles({});
  const note = row.notes?.exercise;
  const last = row.previousNotes?.exercise;
  if (!last && !note && !row.did?.length) return null;
  return (
    <div className={c.notes}>
      {note && <Body1 className={c.written}>{note}</Body1>}
      {last && <Caption1 className={mergeClasses(c.written, c.muted)}>{strings.noteLast(last)}</Caption1>}
      {row.did?.length ? <NoteButton row={row} set={null} /> : null}
    </div>
  );
}
