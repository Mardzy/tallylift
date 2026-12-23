import { z } from 'zod';
import { sessionSchema } from '../splits/session/sessionSchema';

/** What the person fills in on "Save as a session". */
export interface SaveAsSessionValues {
  name: string;
  /** Where the session goes: at the end of the rotation, or kept as a spare. */
  where: 'spare' | 'rotation';
}

/** The sheet's rules: the splits' session-name rules, plus the rotation-or-spare choice. `others` are the split's sessions. */
export function saveAsSessionSchema(others: readonly string[]) {
  return sessionSchema(others)
    .pick({ name: true })
    .extend({ where: z.enum(['spare', 'rotation']) });
}
