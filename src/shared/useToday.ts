import * as React from 'react';
import { todayIso } from '../../lib/dates';
import { watchDay } from './watchDay';

/** Today's date, which turns over by itself when the window stays open past midnight (#822). */
export function useToday(): string {
  const [today, setToday] = React.useState(todayIso);
  React.useEffect(() => {
    return watchDay(() => setToday(todayIso()));
  }, []);
  return today;
}
