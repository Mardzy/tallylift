import { useQuery } from '@tanstack/react-query';
import { parseProgram, type Program } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { Logs } from '../../../lib/types';
import { dataKeys } from '../../data/hooks';

export interface SplitInfo {
  athlete: string;
  program: Program | null;
  logs: Logs;
}

/** The active split's program and the logs, read again whenever they change. Null until the first read. */
export function useSplitInfoState(store: WritableStore): SplitInfo | null {
  const query = useQuery({
    queryKey: dataKeys.splitInfo(),
    queryFn: async (): Promise<SplitInfo> => {
      const athlete = await store.defaultAthlete();
      const md = await store.readProgramMd(athlete);
      return { athlete, program: md ? parseProgram(md) : null, logs: await store.readLogs(athlete) };
    },
  });
  return query.data ?? null;
}
