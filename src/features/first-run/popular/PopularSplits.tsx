import { PopularBody } from './PopularBody';
import { PopularProvider } from './PopularContext';

/** A guide to the splits people commonly follow and who each tends to suit. It informs, it never recommends: picking one opens it in the builder. */
export function PopularSplits({ parent = null }: { parent?: string | null }) {
  return (
    <PopularProvider parent={parent}>
      <PopularBody />
    </PopularProvider>
  );
}
