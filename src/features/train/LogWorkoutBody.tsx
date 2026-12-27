import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../shared/forms';
import { SkeletonRows, TitleBar } from '../../ui';
import { useLogWorkoutContext } from './LogWorkoutContext';
import { LogWorkoutForm } from './LogWorkoutForm';
import { strings } from './strings';
import { useLogWorkoutStyles } from './useLogWorkoutStyles.styles';

/** The title bar and, under it, the form, a skeleton while the data loads, or why it did not. */
export function LogWorkoutBody() {
  const status = useLogWorkoutContext(s => s.status);
  const loadError = useLogWorkoutContext(s => s.loadError);
  const mirrored = useLogWorkoutContext(s => s.mirrored);
  const back = useLogWorkoutContext(s => s.back);
  const guard = useLogWorkoutContext(s => s.guard);
  const classes = useLogWorkoutStyles({});
  return (
    <main>
      <TitleBar title={strings.logWorkout.title} mirrored={mirrored} backHref={back} backLabel={strings.back} />
      {status === 'loading' && <SkeletonRows count={3} label={strings.logWorkout.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error">
            <MessageBarBody role="alert">{strings.readError(loadError ?? '')}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && <LogWorkoutForm />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
