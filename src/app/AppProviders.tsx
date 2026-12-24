import { QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { loadCoachKey } from '../shared/coach';
import { AppChat } from './AppChat';
import { AppToaster } from './AppToaster';
import { StatusBarScrim } from './shell/StatusBarScrim';
import { createQueryClient } from './queryClient';
import { StoreProvider } from './StoreProvider';
import { useTextFieldZoomStyles } from '../ui/useTextFieldZoomStyles.styles';
import { useSystemBars } from './useSystemBars';

/** What every screen stands on: TanStack Query, the data folder and its store, and the toasts. */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(createQueryClient);
  useSystemBars();
  useTextFieldZoomStyles();
  // The AI coach's key comes from the secret store, and an older build's copy in localStorage moves there (#316).
  React.useEffect(() => void loadCoachKey(), []);
  return (
    <QueryClientProvider client={client}>
      <StoreProvider>
        <AppChat>{children}</AppChat>
      </StoreProvider>
      <AppToaster />
      <StatusBarScrim />
    </QueryClientProvider>
  );
}
