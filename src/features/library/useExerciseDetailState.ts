// The exercise detail's state (#211): the exercise and its logged days, Archive/Restore and Delete with Undo.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { splitUses } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { ExerciseDisplay, Logs } from '../../../lib/types';
import { useSettings } from '../../shared/settings';
import {
  daysOf,
  daysUsed,
  deleteRuleOf,
  historyView,
  type DeleteRule,
  type HistoryView,
  type LoggedDay,
} from './exerciseHistoryRules';
import { useExerciseDetailActionsState } from './useExerciseDetailActionsState';

export interface ExerciseDetailProps {
  store: WritableStore;
  /** The exercise's id: its name in the logs. */
  id: string;
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
  /** Beside the list (from 1024 px): no page of its own, so no `main`, no h1 and no Back. */
  embedded?: boolean;
  /** Opened as a peek over another screen: Edit leaves it through its history layer, and Delete closes it. */
  peek?: { onClose: () => void };
}

interface Loaded {
  logs: Logs;
  exercise: ExerciseDisplay | undefined;
  /** A session of a split lists the exercise, so it can't be deleted. */
  inSplit: boolean;
}

async function readDetail(store: WritableStore, id: string): Promise<Loaded> {
  const athlete = await store.defaultAthlete();
  const [logs, names, program, saved] = await Promise.all([
    store.readLogs(athlete),
    store.readExerciseNames(),
    store.readProgramMd(athlete),
    store.listSplits(athlete),
  ]);
  const exercise = names[id];
  const spellings = [id, exercise?.name ?? id, ...(exercise?.aliases ?? [])];
  // Saved splits too: one can be made active again.
  const inSplit = [program ?? '', ...saved.map(s => s.text)].some(md => splitUses(md, spellings));
  return { logs, exercise, inSplit };
}

export function useExerciseDetailState({ store, id, back, embedded = false, peek }: ExerciseDetailProps) {
  const { units, leftHanded } = useSettings();
  // Starts with `data`, so a write to a log or the exercises refetches it.
  const query = useQuery<Loaded, Error>({
    queryKey: ['data', 'library-detail', id],
    queryFn: () => readDetail(store, id),
  });
  const exercise = query.data?.exercise;
  const logs = query.data?.logs;

  const days: LoggedDay[] = React.useMemo(() => (logs ? daysOf(logs, id) : []), [logs, id]);
  const history: HistoryView = React.useMemo(() => historyView(days, units), [days, units]);
  const used = logs ? daysUsed(logs, id) : 0;
  const rule: DeleteRule = exercise ? deleteRuleOf(exercise, used, query.data!.inSplit) : 'builtin';

  const actions = useExerciseDetailActionsState({ store, id, exercise, rule, onRemoved: peek?.onClose });

  return {
    status: query.isError ? ('failed' as const) : query.data ? ('ready' as const) : ('loading' as const),
    loadError: query.error ? query.error.message : null,
    id,
    exercise,
    back,
    embedded,
    peeking: peek !== undefined,
    mirrored: leftHanded,
    used,
    rule,
    history,
    points: days,
    units,
    ...actions,
  };
}

export type ExerciseDetailState = ReturnType<typeof useExerciseDetailState>;
