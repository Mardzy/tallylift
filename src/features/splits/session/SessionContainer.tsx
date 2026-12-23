import { SessionProvider } from './SessionContext';
import { SessionScreen } from './SessionScreen';
import type { SessionOptions } from './useSessionState';

/** The session screen with its state: what the route renders. */
export function SessionContainer(options: SessionOptions) {
  return (
    <SessionProvider {...options}>
      <SessionScreen />
    </SessionProvider>
  );
}
