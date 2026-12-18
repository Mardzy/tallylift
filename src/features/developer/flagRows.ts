import { FLAG_NAMES, FLAGS, flagValue, type FlagName, type FlagsState } from '../../shared/flags';

export interface FlagRowData {
  name: FlagName;
  description: string;
  issue: number;
  defaultOn: boolean;
  on: boolean;
}

/** One row per known flag, in the order FLAGS lists them, with its value on this device. */
export function flagRows(overrides: FlagsState['overrides']): FlagRowData[] {
  return FLAG_NAMES.map(name => ({
    name,
    description: FLAGS[name].description,
    issue: FLAGS[name].issue,
    defaultOn: FLAGS[name].default,
    on: flagValue(name, overrides),
  }));
}
