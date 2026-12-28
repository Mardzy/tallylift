import { IconTile, ListRow } from '../../ui';
import { ChoiceGlyph, type ChoiceGlyphKind } from './ChoiceGlyph';
import { useFirstRunContext } from './firstRunContext';

/** One way to start: a tile, a title and a note, as a row that does something when pressed. */
export function Choice(props: {
  title: string;
  note: string;
  glyph: ChoiceGlyphKind;
  onClick: () => void;
  disabled?: boolean;
}) {
  const mirrored = useFirstRunContext(s => s.mirrored);
  return (
    <ListRow
      title={props.title}
      secondary={props.note}
      tile={
        <IconTile>
          <ChoiceGlyph kind={props.glyph} />
        </IconTile>
      }
      onClick={props.onClick}
      disabled={props.disabled ?? false}
      mirrored={mirrored}
    />
  );
}
