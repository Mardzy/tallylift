import * as React from 'react';
import { Glyph } from '../../../shared/plan-editor';
import { Button } from '../../../ui';
import { sessionStrings as strings } from '../strings';
import { PencilGlyph } from './PencilGlyph';
import { useSessionContext } from './SessionContext';
import { useSessionStyles } from './useSessionStyles.styles';

/** Move up, Move down, Edit and Remove for one exercise, each a 48 px icon button that names the exercise. */
export function SlotButtons({ n }: { n: number }) {
  const slot = useSessionContext(s => s.slots[n]);
  const last = useSessionContext(s => s.slots.length - 1);
  const names = useSessionContext(s => s.names);
  const session = useSessionContext(s => s.session?.name ?? '');
  const mirrored = useSessionContext(s => s.mirrored);
  const move = useSessionContext(s => s.move);
  const removeSlot = useSessionContext(s => s.removeSlot);
  const classes = useSessionStyles({ mirrored });
  const si = slot?.si ?? 0;
  const ki = slot?.ki ?? 0;
  const up = React.useCallback(() => void move(n, -1), [move, n]);
  const down = React.useCallback(() => void move(n, 1), [move, n]);
  const remove = React.useCallback(() => void removeSlot(si, ki), [removeSlot, si, ki]);
  if (!slot) return null;
  const name = names[slot.slot.exercise]?.name ?? slot.slot.exercise;
  return (
    <div className={classes.buttons}>
      <Button
        appearance="subtle"
        aria-label={strings.moveUp({ name })}
        icon={<Glyph kind="up" />}
        disabled={n === 0}
        onClick={up}
      />
      <Button
        appearance="subtle"
        aria-label={strings.moveDown({ name })}
        icon={<Glyph kind="down" />}
        disabled={n === last}
        onClick={down}
      />
      <Button
        as="a"
        href={`#/splits/${encodeURIComponent(session)}/slot/${si}-${ki}`}
        appearance="subtle"
        aria-label={strings.editSlot({ name })}
        icon={<PencilGlyph />}
      />
      <Button
        appearance="subtle"
        aria-label={strings.removeSlot({ name })}
        icon={<Glyph kind="remove" />}
        onClick={remove}
      />
    </div>
  );
}
