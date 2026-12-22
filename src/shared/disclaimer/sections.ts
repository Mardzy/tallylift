import { strings } from './strings';

export interface DisclaimerSection {
  heading: string;
  text: string;
}

const ORDER = [
  'advice',
  'doctor',
  'body',
  'risk',
  'guarantee',
  'liability',
  'data',
] as const satisfies readonly (keyof typeof strings.sections)[];

/** The full disclaimer, in reading order. */
export const disclaimerSections: readonly DisclaimerSection[] = ORDER.map(id => strings.sections[id]);
