import { ListRow } from '../../ui';
import { RotationButtons } from './RotationButtons';
import { strings } from './strings';
import { useRotationEditorContext } from './rotationEditorContext';

/** One entry of the rotation: the session's name, its position and the buttons. */
export function RotationRow({ index }: { index: number }) {
  const name = useRotationEditorContext(s => s.rotation[index] ?? '');
  const unknown = useRotationEditorContext(s => s.unknown.includes(index));
  const mirrored = useRotationEditorContext(s => s.mirrored);
  return (
    <ListRow
      title={name}
      secondary={
        unknown
          ? strings.rotationUnknownPosition({ position: index + 1 })
          : strings.rotationPosition({ position: index + 1 })
      }
      trailing={<RotationButtons index={index} />}
      mirrored={mirrored}
    />
  );
}
