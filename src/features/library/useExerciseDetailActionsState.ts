// What the exercise detail can do (#211): Archive and Restore, and Delete, each with an Undo toast.
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { ExerciseDisplay } from '../../../lib/types';
import { showToast } from '../../toast';
import type { DeleteRule } from './exerciseHistoryRules';
import { strings } from './strings';

/** Where Delete goes: the list. */
export const LIST_HREF = '#/exercises';

/** What the person is being asked to confirm. */
export type Confirming = 'archive' | 'delete' | null;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

interface Options {
  store: WritableStore;
  id: string;
  exercise: ExerciseDisplay | undefined;
  rule: DeleteRule;
  /** Called after Delete instead of going to the list: the peek over a workout just closes. */
  onRemoved?: (() => void) | undefined;
}

export function useExerciseDetailActionsState({ store, id, exercise, rule, onRemoved }: Options) {
  const client = useQueryClient();
  const [confirming, setConfirming] = React.useState<Confirming>(null);
  const [failure, setFailure] = React.useState<string | null>(null);

  const reread = React.useCallback(() => client.invalidateQueries({ queryKey: ['data'] }), [client]);
  const fail = (error: unknown) => setFailure(strings.detail.saveFailed(message(error)));
  const undo = (previous: ExerciseDisplay) => () => store.saveExercise(id, previous).then(reread).catch(fail);

  const setArchived = async (archived: boolean) => {
    if (!exercise) return;
    setConfirming(null);
    setFailure(null);
    try {
      await store.saveExercise(id, { ...exercise, archived });
      await reread();
    } catch (error) {
      fail(error);
      return;
    }
    const text = archived ? strings.detail.archivedToast : strings.detail.restoredToast;
    showToast(text(exercise.name), { label: strings.detail.undo, run: undo(exercise) });
  };

  const remove = async () => {
    if (!exercise || rule !== 'free') return;
    setConfirming(null);
    setFailure(null);
    try {
      await store.removeExercise(id);
      if (onRemoved) onRemoved();
      else window.location.hash = LIST_HREF;
      await reread();
    } catch (error) {
      fail(error);
      return;
    }
    showToast(strings.detail.deletedToast(exercise.name), { label: strings.detail.undo, run: undo(exercise) });
  };

  return {
    confirming,
    failure,
    askArchive: () => setConfirming('archive'),
    askDelete: () => setConfirming('delete'),
    cancelConfirm: () => setConfirming(null),
    confirm: () => void (confirming === 'delete' ? remove() : setArchived(true)),
    restore: () => void setArchived(false),
  };
}
