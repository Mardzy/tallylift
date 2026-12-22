import * as React from 'react';
import { validatePlan, type Plan, type PlanIssue, type PlanSession } from '../../../../lib/templates';
import type { ExerciseNames } from '../../../../lib/types';
import type { Draft } from '../../../shared/onboarding';
import { useSettingsStore } from '../../../shared/settings';
import { addSession, duplicateNameIssues, duplicateSession, removeSession, replaceSession } from './planChanges';
import { builderStrings as strings } from './strings';
import { useSessionKeys } from './useSessionKeys';

/** The exercises the add field offers: the library's, without the archived ones, by name. */
export function exerciseNames(library: ExerciseNames): string[] {
  return Object.entries(library)
    .filter(([, e]) => !e.archived)
    .map(([id]) => id)
    .sort((a, b) => (library[a]?.name ?? a).localeCompare(library[b]?.name ?? b));
}

/** What the edit step does to the draft's plan: the split name, each session, the rotation, and asking before a session goes. */
export function useEditStepState(
  draft: Draft,
  setDraft: React.Dispatch<React.SetStateAction<Draft>>,
  library: ExerciseNames,
) {
  const plan = draft.plan;
  const units = useSettingsStore(s => s.units);
  const keys = useSessionKeys(plan?.sessions.length ?? 0);
  const [removing, setRemoving] = React.useState<{ index: number; name: string } | null>(null);
  const change = React.useCallback(
    (fn: (p: Plan) => Plan) => setDraft(d => (d.plan ? { ...d, plan: fn(d.plan) } : d)),
    [setDraft],
  );
  const exercises = React.useMemo(() => exerciseNames(library), [library]);
  const setSplitName = React.useCallback((name: string) => change(p => ({ ...p, name })), [change]);
  const changeSession = React.useCallback(
    (index: number, session: PlanSession) => change(p => replaceSession(p, index, session)),
    [change],
  );
  const setRotation = React.useCallback((rotation: string[]) => change(p => ({ ...p, rotation })), [change]);
  const add = React.useCallback(() => {
    keys.append();
    change(p => addSession(p, strings.newSession));
  }, [keys, change]);
  const duplicate = React.useCallback(
    (index: number) => {
      keys.insertAfter(index);
      change(p => duplicateSession(p, index, strings.copySuffix));
    },
    [keys, change],
  );
  const askRemove = React.useCallback(
    (index: number) => setRemoving({ index, name: plan?.sessions[index]?.name ?? '' }),
    [plan],
  );
  const cancelRemove = React.useCallback(() => setRemoving(null), []);
  const confirmRemove = React.useCallback(() => {
    if (removing) {
      keys.removeAt(removing.index);
      change(p => removeSession(p, removing.index));
    }
    setRemoving(null);
  }, [keys, change, removing]);
  const extraIssues: PlanIssue[][] = (plan?.sessions ?? []).map((_, i) => (plan ? duplicateNameIssues(plan, i) : []));
  return {
    plan,
    units,
    exercises,
    sessionKeys: keys.ids,
    extraIssues,
    hasProblems: plan ? validatePlan(plan).length > 0 : false,
    canRemove: (plan?.sessions.length ?? 0) > 1,
    removing,
    setSplitName,
    changeSession,
    setRotation,
    add,
    duplicate,
    askRemove,
    cancelRemove,
    confirmRemove,
  };
}
