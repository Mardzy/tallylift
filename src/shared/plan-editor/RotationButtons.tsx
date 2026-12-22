import * as React from 'react';
import { Button } from '../../ui';
import { Glyph } from './Glyph';
import { strings } from './strings';
import { useRotationEditorContext } from './rotationEditorContext';
import { useRotationEditorStyles } from './useRotationEditorStyles.styles';

/** Move up, move down and remove for one entry, each a 48 px icon button that names the session and its position. */
export function RotationButtons({ index }: { index: number }) {
  const name = useRotationEditorContext(s => s.rotation[index] ?? '');
  const last = useRotationEditorContext(s => s.rotation.length - 1);
  const id = useRotationEditorContext(s => s.ids[index]);
  const focus = useRotationEditorContext(s => s.focus);
  const clearFocus = useRotationEditorContext(s => s.clearFocus);
  const moveEntry = useRotationEditorContext(s => s.moveEntry);
  const askRemove = useRotationEditorContext(s => s.askRemove);
  const upRef = React.useRef<HTMLButtonElement>(null);
  const downRef = React.useRef<HTMLButtonElement>(null);
  const classes = useRotationEditorStyles();
  const position = index + 1;
  // After a move the pressed button may be disabled (the entry reached an end): focus the other one then.
  React.useEffect(() => {
    if (!focus || focus.id !== id) return;
    const first = focus.by < 0 ? upRef : downRef;
    const second = focus.by < 0 ? downRef : upRef;
    (first.current?.disabled ? second : first).current?.focus();
    clearFocus();
  }, [focus, id, clearFocus]);
  const up = React.useCallback(() => moveEntry(index, -1), [moveEntry, index]);
  const down = React.useCallback(() => moveEntry(index, 1), [moveEntry, index]);
  const remove = React.useCallback(() => askRemove(index), [askRemove, index]);
  return (
    <div className={classes.buttons}>
      <Button
        ref={upRef}
        appearance="subtle"
        aria-label={strings.rotationMoveUp({ name, position })}
        icon={<Glyph kind="up" />}
        disabled={index === 0}
        onClick={up}
      />
      <Button
        ref={downRef}
        appearance="subtle"
        aria-label={strings.rotationMoveDown({ name, position })}
        icon={<Glyph kind="down" />}
        disabled={index === last}
        onClick={down}
      />
      <Button
        appearance="subtle"
        aria-label={strings.rotationRemove({ name, position })}
        icon={<Glyph kind="remove" />}
        onClick={remove}
      />
    </div>
  );
}
