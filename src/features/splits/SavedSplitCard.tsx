import * as React from 'react';
import { ActionRow, Button, ListGroup, ListRow } from '../../ui';
import { rotationChain, savedName, type SavedSplit } from './splitsModel';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';
import { useSplitsStyles } from './useSplitsStyles.styles';

/** One saved split: its name and what it holds, with Use, Duplicate and Delete. */
export function SavedSplitCard({ item }: { item: SavedSplit }) {
  const mirrored = useSplitsContext(s => s.mirrored);
  const askUse = useSplitsContext(s => s.askUse);
  const askDelete = useSplitsContext(s => s.askDelete);
  const duplicate = useSplitsContext(s => s.duplicate);
  const classes = useSplitsStyles({});
  const { file, program } = item;
  const use = React.useCallback(() => askUse(file), [askUse, file]);
  const remove = React.useCallback(() => askDelete(file), [askDelete, file]);
  const copy = React.useCallback(() => void duplicate(file), [duplicate, file]);
  const name = savedName(item);
  const chain = rotationChain(program.rotation);
  const detail = strings.savedDetail({ status: program.status, sessions: program.sessions.length });
  return (
    <article aria-label={strings.savedLabel({ name })} className={classes.saved}>
      <ListGroup>
        <ListRow title={name} secondary={chain ? `${detail} · ${chain}` : detail} mirrored={mirrored} />
      </ListGroup>
      <ActionRow
        mirrored={mirrored}
        secondary={
          <>
            <Button aria-label={strings.deleteFor({ name })} onClick={remove}>
              {strings.delete}
            </Button>
            <Button aria-label={strings.duplicateFor({ name })} onClick={copy}>
              {strings.duplicate}
            </Button>
          </>
        }
        primary={
          <Button appearance="primary" aria-label={strings.useFor({ name })} onClick={use}>
            {strings.use}
          </Button>
        }
      />
    </article>
  );
}
