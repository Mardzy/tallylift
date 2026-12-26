import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { CalendarState } from './useCalendarState';

const CalendarContext = createContext<CalendarState | undefined>(undefined);

export const CalendarProvider = CalendarContext.Provider;

/** One slice of the calendar's state. Throws outside the provider: that is a bug. */
export function useCalendarContext<T>(selector: (state: CalendarState) => T): T {
  return useContextSelector(CalendarContext, value => {
    if (!value) throw new Error('wrap the calendar in <CalendarProvider>');
    return selector(value);
  });
}
