import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';

/** Where a new split comes from: the builder, or one of the popular splits. */
export function StartSplit() {
  const inactive = useSplitsContext(s => s.inactive);
  const mirrored = useSplitsContext(s => s.mirrored);
  return (
    <ListGroup header={<SectionHeader>{strings.startHeading}</SectionHeader>}>
      <ListRow
        title={strings.build}
        secondary={inactive ? strings.startNoteInactive : strings.startNote}
        href="#/build"
        mirrored={mirrored}
      />
      <ListRow title={strings.popular} href="#/splits/~popular" mirrored={mirrored} />
    </ListGroup>
  );
}
