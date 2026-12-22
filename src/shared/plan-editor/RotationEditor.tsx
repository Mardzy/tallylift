import { RotationEditorProvider } from './rotationEditorContext';
import { RotationEditorView } from './RotationEditorView';
import { useRotationEditorState, type RotationEditorProps } from './useRotationEditorState';

export type { RotationEditorProps } from './useRotationEditorState';

/**
 * Edits the order sessions come up in: move, add and remove entries. A session may appear more than once.
 * Generic over the plan: the caller holds the rotation and saves it; there are no routes or store calls here.
 */
export function RotationEditor(props: RotationEditorProps) {
  const state = useRotationEditorState(props);
  return (
    <RotationEditorProvider value={state}>
      <RotationEditorView className={props.className} />
    </RotationEditorProvider>
  );
}
