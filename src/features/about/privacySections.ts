import { privacy } from './strings';

export interface PrivacySection {
  heading: string;
  text: string;
}

const ORDER = [
  'files',
  'github',
  'coach',
  'updates',
  'secrets',
  'tracking',
] as const satisfies readonly (keyof typeof privacy.sections)[];

/** The privacy card's rows, in reading order. */
export const privacySections: readonly PrivacySection[] = ORDER.map(id => privacy.sections[id]);
