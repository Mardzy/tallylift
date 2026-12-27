import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { ListDetail, SkeletonRows, TitleBar } from '../../ui';
import { CalendarDayPanel } from './CalendarDayPanel';
import { CalendarMonth } from './CalendarMonth';
import { CalendarPlanSheet } from './CalendarPlanSheet';
import { CalendarWeeksSheet } from './CalendarWeeksSheet';
import { CalendarProvider } from './calendarContext';
import { strings } from './strings';
import { useCalendarState, type CalendarOptions } from './useCalendarState';
import { useCalendarStyles } from './useCalendarStyles.styles';

/** Train's calendar, at #/today/calendar: a month of done and planned days, and the selected day under or beside it. */
export function CalendarScreen({ store, back, day }: CalendarOptions & { back: string }) {
  const c = useCalendarStyles();
  const state = useCalendarState({ store, ...(day ? { day } : {}) });
  return (
    <CalendarProvider value={state}>
      <main onClickCapture={state.keepDay}>
        <TitleBar
          title={strings.calendarTitle}
          backHref={back}
          backLabel={strings.overviewBack}
          mirrored={state.mirrored}
        />
        <div className={c.root}>
          {state.loading ? (
            <SkeletonRows count={4} label={strings.loading} />
          ) : state.error ? (
            <MessageBar intent="error">
              <MessageBarBody role="alert">{strings.readError(state.error.message)}</MessageBarBody>
            </MessageBar>
          ) : state.wide ? (
            <ListDetail
              list={<CalendarMonth />}
              detail={<CalendarDayPanel />}
              showDetail={false}
              mirrored={state.mirrored}
            />
          ) : (
            <>
              <CalendarMonth />
              <CalendarDayPanel />
            </>
          )}
        </div>
        <CalendarPlanSheet />
        <CalendarWeeksSheet />
      </main>
    </CalendarProvider>
  );
}
