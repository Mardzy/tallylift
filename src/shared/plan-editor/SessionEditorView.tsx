import { Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { SessionIssues } from './SessionIssues';
import { AddSlot } from './AddSlot';
import { RemoveSlotConfirm } from './RemoveSlotConfirm';
import { SlotList } from './SlotList';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';
import { useSessionEditorStyles } from './useSessionEditorStyles.styles';

/** The session editor's layout: name, problems, the exercises, the add field. */
export function SessionEditorView({ className }: { className?: string | undefined }) {
  const mirrored = useSessionEditorContext(s => s.mirrored);
  const name = useSessionEditorContext(s => s.session.name);
  const nameIssues = useSessionEditorContext(s => s.nameIssues);
  const setName = useSessionEditorContext(s => s.setName);
  const classes = useSessionEditorStyles({ mirrored, className });
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => setName(data.value), [setName]);
  return (
    <div className={classes.root}>
      <Field
        label={strings.nameLabel}
        validationState={nameIssues.length ? 'error' : 'none'}
        {...(nameIssues.length > 0 && { validationMessage: nameIssues.map(strings.issue).join('. ') })}
      >
        <Input value={name} onChange={change} className={classes.input} />
      </Field>
      <SessionIssues />
      <SlotList />
      <AddSlot />
      <RemoveSlotConfirm />
    </div>
  );
}
