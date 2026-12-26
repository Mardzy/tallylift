import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';
import { useSettingsStore } from '../../shared/settings';
import { useToday } from '../../shared/useToday';
import { breakpointLarge, useMediaQuery } from '../../ui';
import { dayDetail } from './dayDetail';
import { monthDays, monthOf, shiftMonth } from './monthDays';
import { useBumpMissedState } from './useBumpMissedState';
import { useDayPlanState } from './useDayPlanState';

export interface CalendarOptions {
  store: WritableStore;
}

/** The calendar: the month shown, the selected day, and what each holds. Today's month and day to start with. */
export function useCalendarState({ store }: CalendarOptions) {
  // As on Train: a plan whose day passed moves along before it is shown.
  useBumpMissedState(store);
  const today = useToday();
  const mirrored = useSettingsStore(s => s.leftHanded);
  const wide = useMediaQuery(`(min-width: ${breakpointLarge})`);
  const query = useQuery({
    queryKey: [...dataKeys.all, 'calendar'],
    queryFn: async () => store.readLogs(await store.defaultAthlete()),
  });
  // Null until picked: the screen then follows today, also past midnight.
  const [pickedMonth, setMonth] = React.useState<string | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);
  const month = pickedMonth ?? monthOf(today);
  // In another month than the picked day, the panel shows that month's first day.
  const selected = picked && monthOf(picked) === month ? picked : monthOf(today) === month ? today : `${month}-01`;
  const logs = query.data ?? {};
  const select = React.useCallback((date: string) => setPicked(date), []);
  const step = React.useCallback((by: number) => setMonth(m => shiftMonth(m ?? monthOf(today), by)), [today]);
  // A moved plan stays selected, in its new month.
  const follow = React.useCallback((date: string) => {
    setPicked(date);
    setMonth(monthOf(date));
  }, []);
  const plans = useDayPlanState({ store, onMoved: follow });
  return {
    today,
    plans,
    loading: query.isLoading,
    error: query.error,
    mirrored,
    wide,
    month,
    grid: monthDays(month, logs, today),
    selected,
    detail: dayDetail(logs, selected, today),
    select,
    step,
  };
}

export type CalendarState = ReturnType<typeof useCalendarState>;
