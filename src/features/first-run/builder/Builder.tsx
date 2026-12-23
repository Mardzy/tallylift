import type { ExerciseNames } from '../../../../lib/types';
import { BuilderBody } from './BuilderBody';
import { BuilderProvider } from './BuilderContext';

/** "Build my split": a short builder inside the app that autosaves a draft on every change. */
export function Builder({ library }: { library: ExerciseNames }) {
  return (
    <BuilderProvider library={library}>
      <BuilderBody />
    </BuilderProvider>
  );
}
