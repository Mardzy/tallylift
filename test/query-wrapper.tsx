import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as React from 'react';

/** A wrapper giving a hook or component under test its own TanStack Query client, with no retries. */
export function queryWrapper(): React.FC<{ children: React.ReactNode }> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function QueryWrapper({ children }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}
