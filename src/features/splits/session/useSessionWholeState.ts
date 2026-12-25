import * as React from 'react';
import {
  moveSession,
  parseProgram,
  removeSession,
  setRotation,
  setSession,
  type ProgramSession,
} from '../../../../lib/program';
import { showToast } from '../../../toast';
import { copyName, type SplitsData } from '../splitsModel';
import { sessionStrings as strings } from '../strings';
import { routeSegment } from '../../../shared/route-segment/routeSegment';

const href = (name: string) => `#/splits/${routeSegment(name)}`;

/** What can be done to the whole session: Duplicate it, or Delete it with an Undo. */
export function useSessionWholeState(
  data: SplitsData | undefined,
  session: ProgramSession | undefined,
  attempt: (work: () => Promise<void>) => Promise<boolean>,
  change: (fn: (md: string) => string) => Promise<void>,
  closeAsk: () => void,
) {
  const duplicate = React.useCallback(async () => {
    if (!session || !data) return;
    const copy = copyName(
      session.name,
      data.program.sessions.map(s => s.name),
    );
    const worked = await attempt(() => change(md => setSession(md, null, { ...session, name: copy })));
    if (!worked) return;
    location.hash = href(copy);
    showToast(strings.duplicated({ name: copy }));
  }, [session, data, attempt, change]);
  const deleteSession = React.useCallback(async () => {
    closeAsk();
    if (!session || !data) return;
    const rotation = data.program.rotation;
    const index = data.program.sessions.findIndex(s => s.name === session.name);
    if (!(await attempt(() => change(md => removeSession(md, session.name))))) return;
    location.hash = '#/splits';
    const undo = () =>
      void attempt(() =>
        change(md => {
          let out = setSession(md, null, session);
          for (let n = parseProgram(out).sessions.length - 1; n > index; n--) out = moveSession(out, session.name, -1);
          return setRotation(out, rotation);
        }),
      );
    showToast(strings.deleted({ name: session.name }), { label: strings.undo, run: undo });
  }, [session, data, attempt, change, closeAsk]);
  return { duplicate, deleteSession };
}
