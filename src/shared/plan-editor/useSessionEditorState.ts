import * as React from 'react';
import { useSlotIdentity } from './useSlotIdentity';
import { parseReps, formatReps, type PlanIssue, type PlanSession } from '../../../lib/templates';
import { editSlot, MAX_SETS, MIN_SETS, move, newSlot, removeAt, shownIssues, withSlots } from './planEdit';

export interface SessionEditorProps {
  /** The session being edited. The editor holds no copy: every change goes out through `onChange`. */
  session: PlanSession;
  onChange: (session: PlanSession) => void;
  /** Exercises the add field offers. */
  exerciseOptions: readonly string[];
  /** Problems found at plan level, such as a duplicate name, to show beside the session's own. */
  issues?: readonly PlanIssue[];
  /** Left-handed mode. */
  mirrored?: boolean;
  className?: string | undefined;
}

/** Everything the session editor does: the session's edits, the typed reps, and the Remove question. */
export function useSessionEditorState({
  session,
  onChange,
  exerciseOptions,
  issues = [],
  mirrored = false,
}: SessionEditorProps) {
  const [removing, setRemoving] = React.useState<number | null>(null);
  const { ids, addId, moveId, removeId, setDraft, draft, focus, clearFocus } = useSlotIdentity(session.slots.length);
  const apply = React.useCallback(
    (slots: PlanSession['slots']) => onChange(withSlots(session, slots)),
    [session, onChange],
  );
  const setName = React.useCallback((name: string) => onChange({ ...session, name }), [session, onChange]);
  const addSlot = React.useCallback(
    (exercise: string) => {
      addId();
      apply([...session.slots, newSlot(session, exercise)]);
    },
    [session, apply, addId],
  );
  const moveSlot = React.useCallback(
    (index: number, by: -1 | 1) => {
      moveId(index, by);
      apply(move(session.slots, index, by));
    },
    [session, apply, moveId],
  );
  const setSets = React.useCallback(
    (index: number, sets: number) => onChange(editSlot(session, index, { sets })),
    [session, onChange],
  );
  const setReps = React.useCallback(
    (index: number, text: string) => {
      setDraft(index, text);
      const reps = parseReps(text);
      if (reps) onChange(editSlot(session, index, { reps }));
    },
    [session, onChange, setDraft],
  );
  const askRemove = React.useCallback((index: number) => setRemoving(index), []);
  const cancelRemove = React.useCallback(() => setRemoving(null), []);
  const confirmRemove = React.useCallback(() => {
    if (removing !== null) {
      removeId(removing);
      apply(removeAt(session.slots, removing));
    }
    setRemoving(null);
  }, [removing, session, apply, removeId]);
  const shown = React.useMemo(() => shownIssues(session, issues), [session, issues]);
  return {
    session,
    mirrored,
    exerciseOptions,
    nameIssues: shown.name,
    otherIssues: shown.other,
    removing,
    removingExercise: removing === null ? '' : (session.slots[removing]?.exercise ?? ''),
    ids,
    focus,
    clearFocus,
    repsFor: (index: number) => draft(index) ?? formatReps(session.slots[index]?.reps ?? [8, 12]),
    repsInvalid: (index: number) => {
      const text = draft(index);
      return text !== undefined && !parseReps(text);
    },
    minSets: MIN_SETS,
    maxSets: MAX_SETS,
    setName,
    addSlot,
    moveSlot,
    setSets,
    setReps,
    askRemove,
    cancelRemove,
    confirmRemove,
  };
}

export type SessionEditorState = ReturnType<typeof useSessionEditorState>;
