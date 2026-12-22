import * as React from 'react';
import { ActionRow, Button, ListGroup, ListRow } from '../../ui';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import type { CopyRow } from './syncStatus';
import { useSyncStyles } from './useSyncStyles.styles';

/** One set-aside copy: its file and when, then Put back and Delete. */
export function CopyItem({ row }: { row: CopyRow }) {
  const putBack = useSyncContext(s => s.putBack);
  const deleteCopy = useSyncContext(s => s.deleteCopy);
  const mirrored = useSyncContext(s => s.mirrored);
  const classes = useSyncStyles({});
  const onPutBack = React.useCallback(() => putBack(row.file), [putBack, row.file]);
  const onDelete = React.useCallback(() => deleteCopy(row.file), [deleteCopy, row.file]);
  return (
    <div className={classes.item}>
      <ListGroup>
        <ListRow title={row.label} mirrored={mirrored} />
      </ListGroup>
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button appearance="outline" aria-label={strings.copies.deleteFor(row.name)} onClick={onDelete}>
            {strings.copies.delete}
          </Button>
        }
        primary={
          <Button appearance="outline" aria-label={strings.copies.putBackFor(row.name)} onClick={onPutBack}>
            {strings.copies.putBack}
          </Button>
        }
      />
    </div>
  );
}
