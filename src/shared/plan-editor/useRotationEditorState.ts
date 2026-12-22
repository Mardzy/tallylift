import * as React from 'react';
import { move, removeAt, rotationIssues } from './planEdit';
import { useSlotIdentity } from './useSlotIdentity';

export interface RotationEditorProps {
  /** Session names in the order they come up. A name may repeat. The editor holds no copy. */
  rotation: readonly string[];
  onChange: (rotation: string[]) => void;
  /** The plan's sessions: what the add field offers and what the rotation may name. */
  sessionNames: readonly string[];
  /** Left-handed mode. */
  mirrored?: boolean;
  className?: string | undefined;
}

/** Everything the rotation editor does: moving, adding and removing entries, and the Remove question. */
export function useRotationEditorState({ rotation, onChange, sessionNames, mirrored = false }: RotationEditorProps) {
  const [removing, setRemoving] = React.useState<number | null>(null);
  const { ids, addId, moveId, removeId, focus, clearFocus } = useSlotIdentity(rotation.length);
  const add = React.useCallback(
    (name: string) => {
      addId();
      onChange([...rotation, name]);
    },
    [rotation, onChange, addId],
  );
  const moveEntry = React.useCallback(
    (index: number, by: -1 | 1) => {
      moveId(index, by);
      onChange(move(rotation, index, by));
    },
    [rotation, onChange, moveId],
  );
  const askRemove = React.useCallback((index: number) => setRemoving(index), []);
  const cancelRemove = React.useCallback(() => setRemoving(null), []);
  const confirmRemove = React.useCallback(() => {
    if (removing !== null) {
      removeId(removing);
      onChange(removeAt(rotation, removing));
    }
    setRemoving(null);
  }, [removing, rotation, onChange, removeId]);
  const issues = React.useMemo(() => rotationIssues(rotation, sessionNames), [rotation, sessionNames]);
  return {
    rotation,
    sessionNames,
    mirrored,
    issues,
    ids,
    focus,
    clearFocus,
    removing,
    removingName: removing === null ? '' : (rotation[removing] ?? ''),
    add,
    moveEntry,
    askRemove,
    cancelRemove,
    confirmRemove,
  };
}

export type RotationEditorState = ReturnType<typeof useRotationEditorState>;
