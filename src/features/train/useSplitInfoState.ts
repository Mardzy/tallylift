import * as React from 'react';
import { parseProgram, type Program } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { Logs } from '../../../lib/types';

export interface SplitInfo {
  athlete: string;
  program: Program | null;
  logs: Logs;
}

/** The active split's program and the logs, read again whenever the data changes. Null until the first read. */
export function useSplitInfoState(store: WritableStore, revision: number): SplitInfo | null {
  const [info, setInfo] = React.useState<SplitInfo | null>(null);
  React.useEffect(() => {
    let on = true;
    void (async () => {
      const athlete = await store.defaultAthlete();
      const md = await store.readProgramMd(athlete);
      return { athlete, program: md ? parseProgram(md) : null, logs: await store.readLogs(athlete) };
    })().then(
      i => on && setInfo(i),
      () => undefined,
    );
    return () => {
      on = false;
    };
  }, [store, revision]);
  return info;
}
