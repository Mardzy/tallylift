import * as React from 'react';
import { parseReps, formatReps, type PlanIssue, type PlanSession } from '../../../lib/templates';
import {
  editSlot,
  MAX_SETS,
  MIN_SETS,
  move,
  newSlot,
  removeAt,
  sessionIssues,
  splitIssues,
  withSlots,
} from './planEdit';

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
  const [repsText, setRepsText] = React.useState<Record<number, string>>({});
  const apply = React.useCallback(
    (slots: PlanSession['slots']) => {
      setRepsText({});
      onChange(withSlots(session, slots));
    },
    [session, onChange],
  );
  const setName = React.useCallback((name: string) => onChange({ ...session, name }), [session, onChange]);
  const addSlot = React.useCallback(
    (exercise: string) => apply([...session.slots, newSlot(session, exercise)]),
    [session, apply],
  );
  const moveSlot = React.useCallback(
    (index: number, by: -1 | 1) => apply(move(session.slots, index, by)),
    [session, apply],
  );
  const setSets = React.useCallback(
    (index: number, sets: number) => onChange(editSlot(session, index, { sets })),
    [session, onChange],
  );
  const setReps = React.useCallback(
    (index: number, text: string) => {
      setRepsText(t => ({ ...t, [index]: text }));
      const reps = parseReps(text);
      if (reps) onChange(editSlot(session, index, { reps }));
    },
    [session, onChange],
  );
  const askRemove = React.useCallback((index: number) => setRemoving(index), []);
  const cancelRemove = React.useCallback(() => setRemoving(null), []);
  const confirmRemove = React.useCallback(() => {
    if (removing !== null) apply(removeAt(session.slots, removing));
    setRemoving(null);
  }, [removing, session, apply]);
  const shown = React.useMemo(() => {
    const seen = new Set<string>();
    const all = [...sessionIssues(session), ...issues].filter(i => {
      const key = JSON.stringify(i);
      return seen.has(key) ? false : (seen.add(key), true);
    });
    return splitIssues(all);
  }, [session, issues]);
  return {
    session,
    mirrored,
    exerciseOptions,
    nameIssues: shown.name,
    otherIssues: shown.other,
    removing,
    removingExercise: removing === null ? '' : (session.slots[removing]?.exercise ?? ''),
    repsText,
    repsFor: (index: number) => repsText[index] ?? formatReps(session.slots[index]?.reps ?? [8, 12]),
    repsInvalid: (index: number) => repsText[index] !== undefined && !parseReps(repsText[index]),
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
