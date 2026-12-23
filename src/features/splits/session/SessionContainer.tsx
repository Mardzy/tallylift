import { SessionProvider } from './SessionContext';
import { SessionScreen } from './SessionScreen';
import type { SessionOptions } from './useSessionState';

/** The session screen with its state: what the route renders. */
export function SessionContainer({ embedded, ...options }: SessionOptions & { embedded?: boolean }) {
  return (
    <SessionProvider {...options}>
      <SessionScreen embedded={embedded === true} />
    </SessionProvider>
  );
}
