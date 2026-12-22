import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { SkeletonRows } from '../../ui';
import { NoSplit } from './NoSplit';
import { strings } from './strings';
import { TrainPage } from './TrainPage';
import { TrainProvider } from './TrainContext';
import { TrainWorkout } from './TrainWorkout';
import { UpNext } from './UpNext';
import { useTrainScreenState, type TrainScreenOptions } from './useTrainScreenState';

/** Train, at #/today: the active workout, or the split's next session, or the no-split state. */
export function TrainScreen(props: TrainScreenOptions) {
  const state = useTrainScreenState(props);
  const { mode, train } = state;
  if (mode === 'loading') return <SkeletonRows count={4} label={strings.loading} />;
  if (mode === 'error') {
    return (
      <MessageBar intent="error">
        <MessageBarBody role="alert">{strings.readError(train.error?.message ?? '')}</MessageBarBody>
      </MessageBar>
    );
  }
  return (
    <TrainProvider value={state}>
      <TrainPage>
        {mode === 'upnext' && <UpNext />}
        {mode === 'nosplit' && <NoSplit />}
        {mode === 'workout' && <TrainWorkout />}
      </TrainPage>
    </TrainProvider>
  );
}
