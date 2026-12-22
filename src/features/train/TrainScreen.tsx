import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { NoSplit, UpNext } from '../../TodayPlan';
import { SkeletonRows } from '../../ui';
import { strings } from './strings';
import { TrainProvider } from './TrainContext';
import { TrainWorkout } from './TrainWorkout';
import { useTrainScreenState, type TrainScreenOptions } from './useTrainScreenState';

/** Train, at #/today: the active workout, or the split's next session, or the no-split state. */
export function TrainScreen(props: TrainScreenOptions) {
  const state = useTrainScreenState(props);
  const { mode, train, split, proposal, store, reset } = state;
  if (mode === 'loading') return <SkeletonRows count={4} label={strings.loading} />;
  if (mode === 'error') {
    return (
      <MessageBar intent="error">
        <MessageBarBody role="alert">{strings.readError(train.error?.message ?? '')}</MessageBarBody>
      </MessageBar>
    );
  }
  if (mode === 'upnext' && split && proposal)
    return <UpNext store={store} info={split} plan={proposal} onChanged={reset} />;
  if (mode === 'nosplit') return <NoSplit store={store} info={split} onChanged={reset} />;
  return (
    <TrainProvider value={state}>
      <TrainWorkout />
    </TrainProvider>
  );
}
