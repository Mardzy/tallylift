// The exercises of the workout being built: add, change, move, remove. Pure state, no store.
import { useEventCallback } from '@fluentui/react-components';
import * as React from 'react';
import { DEFAULT_REPS, DEFAULT_SETS, moveRow, type WorkoutRow } from './logWorkout';

export function useWorkoutRows() {
  const [rows, setRows] = React.useState<WorkoutRow[]>([]);
  const onAdd = useEventCallback((exercise: string) => {
    if (exercise) setRows(r => [...r, { exercise, sets: DEFAULT_SETS, reps: DEFAULT_REPS }]);
  });
  const patchRow = useEventCallback((index: number, patch: Partial<WorkoutRow>) =>
    setRows(r => r.map((x, i) => (i === index ? { ...x, ...patch } : x))),
  );
  const move = useEventCallback((index: number, by: -1 | 1) => setRows(r => moveRow(r, index, by)));
  const remove = useEventCallback((index: number) => setRows(r => r.filter((_, i) => i !== index)));
  return { rows, setRows, onAdd, patchRow, move, remove };
}
