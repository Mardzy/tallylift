// The active split's own rules (#966), read again whenever its program changes.
import { useQuery } from '@tanstack/react-query';
import { programRules, type ProgramRule } from '../../../lib/program-rules';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';

const NONE: ProgramRule[] = [];

export function useSplitRulesState(store: WritableStore): ProgramRule[] {
  const query = useQuery({
    queryKey: [...dataKeys.splitInfo(), 'rules'],
    queryFn: async () => programRules(await store.readProgramMd(await store.defaultAthlete())),
  });
  return query.data ?? NONE;
}
