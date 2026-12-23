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
  'coach',
  'guarantee',
  'liability',
  'data',
  'age',
  'who',
  'changes',
] as const satisfies readonly (keyof typeof strings.sections)[];

/** The full disclaimer, in reading order. */
export const disclaimerSections: readonly DisclaimerSection[] = ORDER.map(id => strings.sections[id]);
