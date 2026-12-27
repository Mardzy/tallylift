import { Glyph } from '../../shared/plan-editor';
import { Button, ListRow } from '../../ui';
import { strings } from './strings';
import { useEditSplitContext } from './EditSplitContext';
import { useArrowFocus } from './useArrowFocus';
import { useEditSplitStyles } from './useEditSplitStyles.styles';

/** One session of the split with Move up and Move down. */
export function SessionOrderRow({ index }: { index: number }) {
  const name = useEditSplitContext(s => s.order[index] ?? '');
  const last = useEditSplitContext(s => s.order.length - 1);
  const mirrored = useEditSplitContext(s => s.mirrored);
  const move = useEditSplitContext(s => s.moveSession);
  const { upRef, downRef, up, down } = useArrowFocus(index, move);
  const classes = useEditSplitStyles({ mirrored });
  return (
    <ListRow
      title={name}
      mirrored={mirrored}
      trailing={
        <div className={classes.row}>
          <Button
            ref={upRef}
            appearance="subtle"
            aria-label={strings.edit.orderUp({ name })}
            icon={<Glyph kind="up" />}
            disabled={index === 0}
            onClick={up}
          />
          <Button
            ref={downRef}
            appearance="subtle"
            aria-label={strings.edit.orderDown({ name })}
            icon={<Glyph kind="down" />}
            disabled={index === last}
            onClick={down}
          />
        </div>
      }
    />
  );
}
