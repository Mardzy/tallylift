import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as React from 'react';

/** A wrapper giving a hook or component under test a TanStack Query client: its own, with no retries, or the one passed. */
export function queryWrapper(
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
): React.FC<{ children: React.ReactNode }> {
  return function QueryWrapper({ children }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}
