import * as React from 'react';
import { ActionRow, Button, ListGroup, ListRow } from '../../ui';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';
import type { ConflictRow } from './syncStatus';
import { useSyncStyles } from './useSyncStyles.styles';

/** One file held back: why, then Keep mine and Keep GitHub's. */
export function ConflictItem({ row }: { row: ConflictRow }) {
  const keep = useSyncContext(s => s.keep);
  const mirrored = useSyncContext(s => s.mirrored);
  const classes = useSyncStyles({});
  const keepMine = React.useCallback(() => keep(row.path, 'mine'), [keep, row.path]);
  const keepTheirs = React.useCallback(() => keep(row.path, 'theirs'), [keep, row.path]);
  return (
    <div className={classes.item}>
      <ListGroup>
        <ListRow title={row.title} secondary={row.reason} mirrored={mirrored} />
      </ListGroup>
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button appearance="outline" aria-label={strings.conflicts.keepMineFor(row.name)} onClick={keepMine}>
            {strings.conflicts.keepMine}
          </Button>
        }
        primary={
          <Button appearance="outline" aria-label={strings.conflicts.keepTheirsFor(row.name)} onClick={keepTheirs}>
            {strings.conflicts.keepTheirs}
          </Button>
        }
      />
    </div>
  );
}
