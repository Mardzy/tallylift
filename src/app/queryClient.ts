import { QueryClient } from '@tanstack/react-query';

/**
 * The app's one query client. Data comes from the data folder on this device, not a server, so it is refetched when
 * something says it changed (a write, a completed sync, the window regaining focus: see src/data/hooks.tsx) and not on
 * a timer, and a failure shows at once instead of retrying behind the user's back.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
    },
  });
}
