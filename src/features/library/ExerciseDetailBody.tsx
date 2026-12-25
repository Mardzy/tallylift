import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { Button, EmptyState, SkeletonRows } from '../../ui';
import { ExerciseActions } from './ExerciseActions';
import { ExerciseCues } from './ExerciseCues';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { ExerciseFacts } from './ExerciseFacts';
import { ExerciseHistory } from './ExerciseHistory';
import { ExerciseLinks } from './ExerciseLinks';
import { ExerciseProgress } from './ExerciseProgress';
import { LIST_HREF } from './useExerciseDetailActionsState';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

const SKELETON_ROWS = 5;

/** What the exercise page and the peek share: loading, failure, not found, and the facts, history and actions. */
export function ExerciseDetailBody({ className }: { className?: string | undefined }) {
  const status = useExerciseDetailContext(s => s.status);
  const loadError = useExerciseDetailContext(s => s.loadError);
  const exercise = useExerciseDetailContext(s => s.exercise);
  const embedded = useExerciseDetailContext(s => s.embedded);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const classes = useExerciseDetailStyles({ className, mirrored });
  const text = strings.detail;
  return (
    <div className={classes.root}>
      {status === 'loading' && <SkeletonRows count={SKELETON_ROWS} label={text.loading} />}
      {status === 'failed' && (
        <MessageBar intent="error">
          <MessageBarBody>{strings.error(loadError ?? '')}</MessageBarBody>
        </MessageBar>
      )}
      {status === 'ready' && !exercise && (
        <EmptyState
          title={text.notFoundTitle}
          text={text.notFoundText}
          action={
            embedded ? undefined : (
              <Button as="a" href={LIST_HREF}>
                {text.notFoundAction}
              </Button>
            )
          }
        />
      )}
      {status === 'ready' && exercise && (
        <>
          <ExerciseFacts />
          <ExerciseCues />
          <ExerciseLinks />
          <ExerciseHistory />
          <ExerciseProgress />
          <ExerciseActions />
        </>
      )}
    </div>
  );
}
