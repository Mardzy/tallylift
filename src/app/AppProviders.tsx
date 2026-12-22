import { QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { AppChat } from './AppChat';
import { AppToaster } from './AppToaster';
import { createQueryClient } from './queryClient';
import { StoreProvider } from './StoreProvider';

/** What every screen stands on: TanStack Query, the data folder and its store, and the toasts. */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      <StoreProvider>
        <AppChat>{children}</AppChat>
      </StoreProvider>
      <AppToaster />
    </QueryClientProvider>
  );
}
