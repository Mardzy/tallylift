import { Button, ListGroup, ListRow, IconTile, SectionHeader } from '../../ui';
import { CoachGlyph } from './CoachGlyph';
import { strings } from './strings';

/** Replace key (a link to the form) and Remove key (asks first). Shown while a key is saved. */
export function CoachKeyGroup({ mirrored, onRemove }: { mirrored: boolean; onRemove: () => void }) {
  return (
    <ListGroup header={<SectionHeader>{strings.keyHeader}</SectionHeader>}>
      <ListRow
        title={strings.replaceKey}
        secondary={strings.replaceKeyHint}
        href="#/more/coach/key"
        mirrored={mirrored}
        tile={
          <IconTile color="slate">
            <CoachGlyph name="key" />
          </IconTile>
        }
      />
      <ListRow
        title={strings.removeKey}
        secondary={strings.removeKeyHint}
        mirrored={mirrored}
        tile={
          <IconTile color="red">
            <CoachGlyph name="trash" />
          </IconTile>
        }
        trailing={
          <Button appearance="outline" onClick={onRemove}>
            {strings.removeAction}
          </Button>
        }
      />
    </ListGroup>
  );
}
