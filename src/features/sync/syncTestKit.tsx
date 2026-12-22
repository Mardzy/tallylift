import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as React from 'react';
import { vi } from 'vitest';
import type { SyncState } from '../../shared/sync';

/** A sync state with nothing in it; tests pass what they care about. */
export function syncState(patch: Partial<SyncState> = {}): SyncState {
  return {
    head: null,
    manifest: {},
    pending: {},
    conflicts: {},
    reasons: {},
    allowed: {},
    lastSync: null,
    lastError: null,
    ...patch,
  };
}

/** The part of the running sync the screen uses, with every call a spy. */
export function fakeSyncFs() {
  return {
    sync: vi.fn().mockResolvedValue({ ok: true, pulled: false }),
    resolve: vi.fn().mockResolvedValue(undefined),
    restoreCopy: vi.fn().mockResolvedValue(undefined),
    deleteCopy: vi.fn().mockResolvedValue(undefined),
    copies: vi.fn().mockResolvedValue([] as { file: string; path: string; at: string }[]),
  };
}

/** A fresh query client around the children, so one test's data never reaches the next. */
export function withQueries(children: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function queryWrapper({ children }: { children: React.ReactNode }) {
  return withQueries(children);
}
