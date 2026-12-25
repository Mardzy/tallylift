import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import { routeSegment } from '../route-segment/routeSegment';

/** What a screen can ask of the peek that shows an exercise over it (#739). */
export interface ExercisePeekApi {
  /** Show the exercise with this id over the current screen, without leaving it. */
  open: (id: string) => void;
}

const ExercisePeekContext = createContext<ExercisePeekApi | undefined>(undefined);

export const ExercisePeekProvider = ExercisePeekContext.Provider;

const FALLBACK: ExercisePeekApi = {
  open: id => {
    location.hash = `#/exercises/${routeSegment(id)}`;
  },
};

/**
 * Opens an exercise's page over the current screen. Screens are features and may not import the library, so the shell
 * provides this. Without a provider (a story or a test) it falls back to the exercise's own page.
 */
export function useExercisePeek(): ExercisePeekApi {
  return useContextSelector(ExercisePeekContext, value => value ?? FALLBACK);
}
