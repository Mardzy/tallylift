import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { WritableStore } from '../../../lib/store/fs-store';
import { queryWrapper } from '../../../test/query-wrapper';
import { useSplitRulesState } from './useSplitRulesState';

describe('useSplitRulesState', () => {
  it("reads the rules of the athlete's program", async () => {
    const store = {
      defaultAthlete: async () => 'sam',
      readProgramMd: async () => '## Progression rules\n- Add a rep.\n',
    } as unknown as WritableStore;
    const { result } = renderHook(() => useSplitRulesState(store), { wrapper: queryWrapper() });
    await waitFor(() => expect(result.current).toEqual([{ title: 'Add a rep.', text: '' }]));
  });
});
