import { Body1 } from '@fluentui/react-components';
import * as React from 'react';
import { Button, ListRow } from '../../ui';
import { DeleteIcon } from './DeleteIcon';
import { EditIcon } from './EditIcon';
import { useProfileContext } from './ProfileContext';
import type { EntryRow as EntryRowData } from './profileView';
import type { EntryKind } from './useProfileState';
import { useProfileStyles } from './useProfileStyles.styles';

export interface EntryRowProps {
  kind: EntryKind;
  row: EntryRowData;
  editHref: string;
  editLabel: string;
  deleteLabel: string;
}

/** One entry: its date, its value, and Edit and Delete as 48 px icon buttons. */
export function EntryRow({ kind, row, editHref, editLabel, deleteLabel }: EntryRowProps) {
  const mirrored = useProfileContext(s => s.mirrored);
  const askDelete = useProfileContext(s => s.askDelete);
  const classes = useProfileStyles({ mirrored });
  const onDelete = React.useCallback(() => askDelete(kind, row.date), [askDelete, kind, row.date]);
  return (
    <ListRow
      title={row.dateLabel}
      {...(kind === 'measurement' && { secondary: row.value })}
      mirrored={mirrored}
      trailing={
        <span className={classes.trailing}>
          {kind === 'weight' && <Body1 className={classes.value}>{row.value}</Body1>}
          <Button as="a" href={editHref} appearance="subtle" icon={<EditIcon />} aria-label={editLabel} />
          <Button appearance="subtle" icon={<DeleteIcon />} aria-label={deleteLabel} onClick={onDelete} />
        </span>
      }
    />
  );
}
