import { SESSION_COLOUR } from '../../theme';
import type { IconTileColour } from '../../ui';

/** The tile colour of a session, by its name: the old session colours, red for any other. */
export function sessionTile(title: string): IconTileColour {
  return SESSION_COLOUR[title.toLowerCase()] ?? 'red';
}
