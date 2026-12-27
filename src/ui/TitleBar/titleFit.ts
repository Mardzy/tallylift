import { longTitle, longTitleWord } from '../tokens';

/** How much room a title needs beside Back and the actions: see the two breakpoints in `tokens.ts`. */
export type TitleFit = 'short' | 'longWord' | 'long';

export function titleFit(title: string): TitleFit {
  if (title.length > longTitle) return 'long';
  return title.split(/\s+/).some(word => word.length >= longTitleWord) ? 'longWord' : 'short';
}
