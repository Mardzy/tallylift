import { ListGroup, SectionHeader } from '../../ui';
import { RotationRow } from './RotationRow';
import { strings } from './strings';
import { useRotationEditorContext } from './rotationEditorContext';

/** The rotation in order, one row each. */
export function RotationList() {
  const rotation = useRotationEditorContext(s => s.rotation);
  const ids = useRotationEditorContext(s => s.ids);
  if (!rotation.length) return null;
  return (
    <ListGroup header={<SectionHeader>{strings.rotationHeading}</SectionHeader>}>
      {rotation.map((_, index) => (
        <RotationRow key={ids[index] ?? index} index={index} />
      ))}
    </ListGroup>
  );
}
