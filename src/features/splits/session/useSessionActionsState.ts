import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { parseProgram, setSession, type ProgramSession } from '../../../../lib/program';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { showToast } from '../../../toast';
import { swapSlots, withSlotAt, withoutSlot } from '../splitsModel';
import type { SplitsData } from '../splitsModel';
import { sessionStrings as strings } from '../strings';
import { useSessionWholeState } from './useSessionWholeState';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** What the session screen can do to its session: move or remove a slot, duplicate it, delete it. Each can be undone where it removes. */
export function useSessionActionsState(
  store: WritableStore,
  data: SplitsData | undefined,
  session: ProgramSession | undefined,
  closeAsk: () => void,
) {
  const client = useQueryClient();
  const [failure, setFailure] = React.useState<string | null>(null);
  const athlete = data?.athlete;
  const name = session?.name;
  /** One change to program.md, then the screens read it again. */
  const change = React.useCallback(
    async (fn: (md: string) => string) => {
      if (athlete === undefined) return;
      await store.updateProgram(athlete, fn);
      await client.invalidateQueries({ queryKey: ['data'] });
    },
    [athlete, store, client],
  );
  const attempt = React.useCallback(async (work: () => Promise<void>) => {
    setFailure(null);
    try {
      await work();
      return true;
    } catch (error) {
      setFailure(strings.notSaved({ message: message(error) }));
      return false;
    }
  }, []);
  const replace = React.useCallback(
    (next: ProgramSession) => change(md => setSession(md, name ?? null, next)),
    [change, name],
  );

  const move = React.useCallback(
    async (n: number, by: -1 | 1) => {
      if (session) await attempt(() => replace(swapSlots(session, n, by)));
    },
    [session, attempt, replace],
  );
  const removeSlot = React.useCallback(
    async (si: number, ki: number) => {
      const slot = session?.sections[si]?.slots[ki];
      if (!session || !slot || name === undefined) return false;
      const section = session.sections[si]!.name;
      if (!(await attempt(() => replace(withoutSlot(session, si, ki))))) return false;
      const undo = () =>
        void attempt(() =>
          change(md => {
            const current = parseProgram(md).sessions.find(s => s.name === name);
            return current ? setSession(md, name, withSlotAt(current, si, ki, slot, section)) : md;
          }),
        );
      const label = data?.names[slot.exercise]?.name ?? slot.exercise;
      showToast(strings.removed({ name: label }), { label: strings.undo, run: undo });
      return true;
    },
    [session, name, data, attempt, replace, change],
  );
  const whole = useSessionWholeState(data, session, attempt, change, closeAsk);
  return { failure, move, removeSlot, ...whole };
}
