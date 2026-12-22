import * as React from 'react';
import { move, removeAt, rotationIssues, unknownEntries } from './planEdit';
import { useRemoveAsk } from './useRemoveAsk';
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
  const removeAsk = useRemoveAsk(rotation, index => {
    removeId(index);
    onChange(removeAt(rotation, index));
  });
  const issues = React.useMemo(() => rotationIssues(rotation, sessionNames), [rotation, sessionNames]);
  return {
    rotation,
    sessionNames,
    mirrored,
    issues,
    ids,
    focus,
    clearFocus,
    removing: removeAsk.removing,
    removingName: removeAsk.removingName,
    addFocus: removeAsk.addFocus,
    unknown: React.useMemo(() => unknownEntries(rotation, sessionNames), [rotation, sessionNames]),
    add,
    moveEntry,
    askRemove: removeAsk.ask,
    cancelRemove: removeAsk.cancel,
    confirmRemove: removeAsk.confirm,
  };
}

export type RotationEditorState = ReturnType<typeof useRotationEditorState>;
