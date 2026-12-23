import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import type { SplitStatus } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import { clearChosenDay } from '../../shared/storage/trainProgress';
import { showToast } from '../../toast';
import type { SplitsData } from './splitsModel';
import { strings } from './strings';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** What the Splits list can do to a split: pause, end or resume it, use, duplicate or delete a saved one. */
export function useSplitsActionsState(
  store: WritableStore,
  data: SplitsData | undefined,
  onChanged: () => void,
  done: () => void,
) {
  const client = useQueryClient();
  const [failure, setFailure] = React.useState<string | null>(null);
  const reread = React.useCallback(async () => {
    onChanged();
    await client.invalidateQueries({ queryKey: ['data'] });
  }, [onChanged, client]);
  /** Runs a write; a failure becomes the sentence shown on the screen. Returns whether it worked. */
  const attempt = React.useCallback(
    async (work: () => Promise<void>) => {
      done();
      setFailure(null);
      try {
        await work();
        return true;
      } catch (error) {
        setFailure(strings.notSaved({ message: message(error) }));
        return false;
      }
    },
    [done],
  );
  const setStatus = React.useCallback(
    async (status: SplitStatus) => {
      if (!data) return;
      const worked = await attempt(async () => {
        await store.setSplitStatus(data.athlete, status);
        clearChosenDay();
        await reread();
      });
      if (worked) showToast(strings[status === 'active' ? 'resumed' : status === 'paused' ? 'paused' : 'ended']);
    },
    [data, store, attempt, reread],
  );
  const activate = React.useCallback(
    async (file: string) => {
      if (!data) return;
      const worked = await attempt(async () => {
        await store.activateSplit(data.athlete, file);
        clearChosenDay();
        await reread();
      });
      if (worked) showToast(strings.switched);
    },
    [data, store, attempt, reread],
  );
  const duplicate = React.useCallback(
    async (file: string) => {
      if (!data) return;
      const worked = await attempt(async () => {
        await store.duplicateSplit(data.athlete, file);
        await reread();
      });
      if (worked) showToast(strings.duplicated);
    },
    [data, store, attempt, reread],
  );
  const remove = React.useCallback(
    async (file: string) => {
      if (!data) return;
      let text = '';
      const worked = await attempt(async () => {
        text = await store.deleteSplit(data.athlete, file);
        await reread();
      });
      if (!worked) return;
      const undo = async () => void (await attempt(() => store.restoreSplit(data.athlete, file, text).then(reread)));
      showToast(strings.deleted, { label: strings.undo, run: undo });
    },
    [data, store, attempt, reread],
  );
  return { failure, setStatus, activate, duplicate, remove };
}
