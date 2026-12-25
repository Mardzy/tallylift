// What the AI coach needs from the open data folder (#174): its writes, a store to read through, and the athlete,
// units and today for each message. Null while no folder is open or the athlete is not known yet.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { createAgentWrites } from '../../lib/agent/tools/write';
import { createCommandRunner } from '../../lib/commands';
import { nowHour, todayIso } from '../../lib/dates';
import type { ExerciseNames } from '../../lib/types';
import { exerciseNames as exercises } from '../../lib/exercise-catalog';
import { useSettings } from '../shared/settings';
import { useStoreContext } from './storeContext';
import type { ChatEnv } from '../features/chat';

export function useChatEnv(): ChatEnv | null {
  const fs = useStoreContext(s => s.fs);
  const store = useStoreContext(s => s.store);
  const dir = useStoreContext(s => s.dir);
  const units = useSettings().units;
  const athlete = useQuery({
    queryKey: ['chat', 'athlete', dir],
    queryFn: () => store!.defaultAthlete(),
    enabled: store !== null,
    staleTime: Infinity,
  }).data;
  const unitsRef = React.useRef(units);
  React.useEffect(() => {
    unitsRef.current = units;
  });
  // One conversation per data folder: a new fs is a new runner, writes and undo journal.
  const writes = React.useMemo(() => {
    if (!fs) return null;
    const runner = createCommandRunner(fs, exercises as ExerciseNames);
    return { runner, writes: createAgentWrites(runner, fs) };
  }, [fs]);
  return React.useMemo(
    () =>
      writes && athlete
        ? {
            writes: writes.writes,
            store: writes.runner.store,
            context: () => ({ athlete, units: unitsRef.current, today: todayIso(), hour: nowHour() }),
          }
        : null,
    [writes, athlete],
  );
}
