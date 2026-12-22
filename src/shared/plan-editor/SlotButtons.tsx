import * as React from 'react';
import { Button } from '../../ui';
import { Glyph } from './Glyph';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';
import { useSessionEditorStyles } from './useSessionEditorStyles.styles';

/** Move up, move down and remove, each a 48 px icon button that names the exercise. */
export function SlotButtons({ index }: { index: number }) {
  const exercise = useSessionEditorContext(s => s.session.slots[index]?.exercise ?? '');
  const last = useSessionEditorContext(s => s.session.slots.length - 1);
  const moveSlot = useSessionEditorContext(s => s.moveSlot);
  const askRemove = useSessionEditorContext(s => s.askRemove);
  const classes = useSessionEditorStyles();
  const up = React.useCallback(() => moveSlot(index, -1), [moveSlot, index]);
  const down = React.useCallback(() => moveSlot(index, 1), [moveSlot, index]);
  const remove = React.useCallback(() => askRemove(index), [askRemove, index]);
  return (
    <div className={classes.slotButtons}>
      <Button
        appearance="subtle"
        aria-label={strings.moveUp({ exercise })}
        icon={<Glyph kind="up" />}
        disabled={index === 0}
        onClick={up}
      />
      <Button
        appearance="subtle"
        aria-label={strings.moveDown({ exercise })}
        icon={<Glyph kind="down" />}
        disabled={index === last}
        onClick={down}
      />
      <Button
        appearance="subtle"
        aria-label={strings.remove({ exercise })}
        icon={<Glyph kind="remove" />}
        onClick={remove}
      />
    </div>
  );
}
