import { BuilderBody } from './BuilderBody';
import { BuilderProvider } from './BuilderContext';
import type { BuilderOptions } from './useBuilderState';

/** "Build my split": a short builder inside the app that autosaves a draft on every change. */
export function Builder(options: BuilderOptions) {
  return (
    <BuilderProvider {...options}>
      <BuilderBody />
    </BuilderProvider>
  );
}
