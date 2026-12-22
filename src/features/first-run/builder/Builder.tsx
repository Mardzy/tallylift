import { BuilderBody } from './BuilderBody';
import { BuilderProvider } from './BuilderContext';

/** "Build my split": a short builder inside the app that autosaves a draft on every change. */
export function Builder() {
  return (
    <BuilderProvider>
      <BuilderBody />
    </BuilderProvider>
  );
}
