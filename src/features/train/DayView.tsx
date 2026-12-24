import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { formatDate } from '../../../lib/dates';
import { Button, EmptyState, SkeletonRows } from '../../ui';
import { ActivityErrorBar } from './ActivityErrorBar';
import { DayActivities } from './DayActivities';
import { DayWorkout } from './DayWorkout';
import { strings } from './strings';
import { TrainProvider } from './TrainContext';
import { useDayViewState, type DayViewOptions } from './useDayViewState';
import { useDayViewStyles } from './useDayViewStyles.styles';

/** One past day, for Results' detail slot: the day's workout, or that there is none with a way back to Results. */
export function DayView({ className, ...options }: DayViewOptions & { className?: string }) {
  const state = useDayViewState(options);
  const c = useDayViewStyles({ className });
  const { mode, train, day, activities, activityError, onDeleteActivity } = state;
  if (mode === 'loading') return <SkeletonRows count={4} label={strings.dayLoading} />;
  if (mode === 'error') {
    return (
      <MessageBar intent="error">
        <MessageBarBody role="alert">{strings.readError(train.error?.message ?? '')}</MessageBarBody>
      </MessageBar>
    );
  }
  if (mode === 'none') {
    return (
      <>
        {activityError ? <ActivityErrorBar message={activityError} /> : null}
        <EmptyState
          title={strings.dayNoneTitle}
          text={strings.dayNoneText(formatDate(day))}
          action={
            <Button as="a" href="#/history">
              {strings.dayBack}
            </Button>
          }
        />
      </>
    );
  }
  return (
    <TrainProvider value={state}>
      <div className={c.root}>
        {mode === 'workout' ? <DayWorkout day={day} /> : null}
        <DayActivities day={day} activities={activities} error={activityError} onDelete={onDeleteActivity} />
      </div>
    </TrainProvider>
  );
}
