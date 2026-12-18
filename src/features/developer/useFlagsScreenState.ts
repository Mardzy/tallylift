import * as React from 'react';
import { FLAG_NAMES, setFlag, useFlagsStore, type FlagName } from '../../shared/flags';
import { flagRows, type FlagRowData } from './flagRows';

export interface FlagsScreenState {
  rows: FlagRowData[];
  toggle: (name: FlagName, on: boolean) => void;
  reset: () => void;
  anyOverride: boolean;
}

export function useFlagsScreenState(): FlagsScreenState {
  const overrides = useFlagsStore(s => s.overrides);
  const rows = React.useMemo(() => flagRows(overrides), [overrides]);
  const toggle = React.useCallback((name: FlagName, on: boolean) => setFlag(name, on), []);
  const reset = React.useCallback(() => FLAG_NAMES.forEach(name => setFlag(name, null)), []);
  return { rows, toggle, reset, anyOverride: Object.keys(overrides).length > 0 };
}
