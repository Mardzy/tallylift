import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { todayIso } from '../../../../lib/dates';
import { parseProgram } from '../../../../lib/program';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { planToLog, planToProgram, type Plan } from '../../../../lib/templates';
import type { ExerciseNames } from '../../../../lib/types';
import { clearDraft } from '../../../shared/onboarding';
import { showToast } from '../../../toast';
import { checkSummary } from './checkSummary';
import { builderStrings as strings } from './strings';

export interface FinishOptions {
  store: WritableStore;
  library: ExerciseNames;
  /** Called after the data folder changed, so screens that read by revision read again. */
  onChanged: () => void;
  plan: Plan | null;
}

/** The check step and what Start this split does: write the split, save its exercises, log the first session, leave. */
export function useFinishState({ store, library, onChanged, plan }: FinishOptions) {
  const hasProgram = useQuery({
    queryKey: ['first-run', 'has-program'],
    queryFn: async () =>
      parseProgram((await store.readProgramMd(await store.defaultAthlete())) ?? '').sessions.length > 0,
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [asking, setAsking] = React.useState(false);
  const replacing = hasProgram.data === true;
  /** Until the question "is there a split already?" is answered, starting could skip the replace warning. */
  const checking = hasProgram.isPending;
  const run = React.useCallback(async () => {
    if (!plan) return;
    setBusy(true);
    setError(null);
    try {
      const athlete = await store.defaultAthlete();
      await store.startSplit(athlete, planToProgram(plan));
      for (const slot of plan.sessions.flatMap(s => s.slots)) {
        const exercise = library[slot.exercise];
        if (exercise) await store.saveExercise(slot.exercise, exercise);
      }
      await store.replaceDay(athlete, todayIso(), planToLog(plan, todayIso()));
      clearDraft();
      onChanged();
      showToast(strings.started);
      location.hash = '#/today';
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }, [plan, store, library, onChanged]);
  const start = React.useCallback(() => {
    if (checking) return;
    if (replacing) setAsking(true);
    else void run();
  }, [checking, replacing, run]);
  const cancel = React.useCallback(() => setAsking(false), []);
  const confirm = React.useCallback(() => {
    setAsking(false);
    void run();
  }, [run]);
  const summary = React.useMemo(() => (plan ? checkSummary(plan, library) : null), [plan, library]);
  return { summary, replacing, checking, busy, error, asking, start, cancel, confirm };
}
