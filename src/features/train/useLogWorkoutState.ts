// Log a workout: a workout for today only, built on the spot or from a copy of a session. It never changes the
// rotation or the saved sessions. Every await and store call of the screen.
import { useEventCallback } from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { planText } from '../../../lib/active';
import { todayIso } from '../../../lib/dates';
import { parseProgram } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useDirtyGuard } from '../../shared/forms';
import { useSettingsStore } from '../../shared/settings';
import { showToast } from '../../toast';
import { rowsFromSession, workoutProblems, workoutSession, type WorkoutProblem } from './logWorkout';
import { exerciseOptions } from './quickAdd';
import { strings } from './strings';
import { useWorkoutRows } from './useWorkoutRows';

export interface LogWorkoutOptions {
  store: WritableStore;
  /** Where Back goes. */
  back: string | null;
}

const TODAY = '#/today';
const text = strings.logWorkout;

/** One problem as the sentence the form shows. */
export function problemText(p: WorkoutProblem): string {
  switch (p.code) {
    case 'name':
      return text.problemName;
    case 'noExercises':
      return text.problemNone;
    case 'sets':
      return text.problemSets(p.row);
    case 'reps':
      return text.problemReps(p.row);
  }
}

export function useLogWorkoutState({ store, back }: LogWorkoutOptions) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  // Starts with `data`, so a write to a log or the exercises reads it again.
  const query = useQuery({
    queryKey: ['data', 'logWorkout'],
    queryFn: async () => {
      const athlete = await store.defaultAthlete();
      const [names, md, logs] = await Promise.all([
        store.readExerciseNames(),
        store.readProgramMd(athlete),
        store.readLogs(athlete),
      ]);
      return {
        options: exerciseOptions(names),
        sessions: md ? parseProgram(md).sessions : [],
        startedToday: logs[todayIso()]?.actual.some(x => x.sets.length) ?? false,
      };
    },
  });
  const [name, setName] = React.useState<string>(text.defaultName);
  const { rows, setRows, onAdd, patchRow, move, remove } = useWorkoutRows();
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const saving = React.useRef(false);
  const data = query.data;
  const guard = useDirtyGuard(name !== text.defaultName || rows.length > 0);

  const onName = useEventCallback((_: unknown, d: { value: string }) => setName(d.value));
  const onCopy = useEventCallback((_: unknown, d: { value: string }) => {
    const session = data?.sessions.find(s => s.name === d.value);
    if (!session) return;
    setName(text.copyName(session.name));
    setRows(rowsFromSession(session));
  });
  const start = useEventCallback(async () => {
    if (saving.current || data?.startedToday) return;
    const problems = workoutProblems(name, rows);
    if (problems.length) return setError(problems.map(problemText).join(text.problemJoin));
    setError(null);
    saving.current = true;
    setBusy(true);
    try {
      const session = workoutSession(name, rows);
      const athlete = await store.defaultAthlete();
      const logs = await store.readLogs(athlete);
      const ok = await store.replaceDay(athlete, todayIso(), planText(session, logs, todayIso()));
      if (!ok) return setError(text.startedWrite);
      showToast(text.ready(session.name));
      guard.navigate(TODAY);
    } catch (e) {
      setError(strings.notSaved(e instanceof Error ? e.message : String(e)));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  });

  return {
    // A failed re-read keeps the form, and what is typed in it, on what was read before.
    status: query.data ? ('ready' as const) : query.isError ? ('failed' as const) : ('loading' as const),
    loadError: query.error?.message ?? null,
    options: data?.options ?? [],
    sessions: data?.sessions ?? [],
    startedToday: data?.startedToday ?? false,
    name,
    rows,
    error,
    busy,
    mirrored,
    guard,
    back: back ?? TODAY,
    onName,
    onCopy,
    onAdd,
    patchRow,
    move,
    remove,
    onStart: () => void start(),
  };
}

export type LogWorkoutState = ReturnType<typeof useLogWorkoutState>;
