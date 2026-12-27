import { Field, Textarea, type TextareaOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useNoteState } from './useNoteState';

/** "Add note" or "Edit note" for an exercise (`set` null) or one of its sets, and the sheet to write it in. */
export function NoteButton({ row, set }: { row: SessionRow; set: number | null }) {
  const note = useNoteState(row, set);
  const mirrored = useTrainContext(s => s.mirrored);
  const { setText } = note;
  const change = React.useCallback((_: unknown, data: TextareaOnChangeData) => setText(data.value), [setText]);
  const what = set === null ? row.name : strings.noteSet(set + 1);
  const close = React.useCallback(() => note.setOpen(false), [note]);
  return (
    <>
      <Button
        appearance="subtle"
        onClick={note.start}
        aria-label={note.saved ? strings.noteEditFor(what) : strings.noteAddFor(what)}
      >
        {note.saved ? strings.noteEdit : strings.noteAdd}
      </Button>
      <Sheet
        open={note.open}
        onOpenChange={note.setOpen}
        title={strings.noteTitle(what)}
        mirrored={mirrored}
        actions={{
          primary: (
            <Button appearance="primary" onClick={note.save}>
              {strings.noteSave}
            </Button>
          ),
          secondary: <Button onClick={close}>{strings.cancel}</Button>,
        }}
      >
        <Field
          label={strings.noteLabel}
          hint={strings.noteHint}
          {...(note.failed && { validationMessage: strings.noteFailed })}
        >
          <Textarea value={note.text} onChange={change} resize="vertical" />
        </Field>
      </Sheet>
    </>
  );
}
