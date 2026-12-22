import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../shared/forms';
import { Button, EmptyState, SkeletonRows, TitleBar } from '../../ui';
import { useExerciseFormContext } from './exerciseFormContext';
import { ExerciseFormView } from './ExerciseFormView';
import { strings } from './strings';
import { useExerciseFormStyles } from './useExerciseFormStyles.styles';

const LIST_HREF = '#/exercises';
const SKELETON_ROWS = 5;

/** The title bar and whichever of loading, failed, missing or the form applies. */
export function ExerciseFormBody() {
  const status = useExerciseFormContext(s => s.status);
  const loadError = useExerciseFormContext(s => s.loadError);
  const guard = useExerciseFormContext(s => s.guard);
  const adding = useExerciseFormContext(s => s.adding);
  const back = useExerciseFormContext(s => s.back);
  const mirrored = useExerciseFormContext(s => s.mirrored);
  const classes = useExerciseFormStyles({});
  const text = strings.form;
  return (
    <main>
      <TitleBar
        title={adding ? text.addTitle : text.editTitle}
        mirrored={mirrored}
        {...(back === null ? {} : { backHref: back, backLabel: strings.back })}
      />
      {status === 'loading' && <SkeletonRows count={SKELETON_ROWS} label={text.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'missing' && (
        <EmptyState
          title={strings.detail.notFoundTitle}
          text={strings.detail.notFoundText}
          action={
            <Button as="a" href={LIST_HREF}>
              {strings.detail.notFoundAction}
            </Button>
          }
        />
      )}
      {status === 'ready' && <ExerciseFormView />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
