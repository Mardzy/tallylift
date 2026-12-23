import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../../shared/forms';
import { Button, EmptyState, SkeletonRows, TitleBar } from '../../../ui';
import { sessionStrings as strings } from '../strings';
import { SessionForm } from './SessionForm';
import { useSessionFormContext } from './SessionFormContext';
import { useSessionStyles } from './useSessionStyles.styles';

/** Add session or Edit session: the title bar and, once the split is read, the form. */
export function SessionFormBody() {
  const status = useSessionFormContext(s => s.status);
  const loadError = useSessionFormContext(s => s.loadError);
  const adding = useSessionFormContext(s => s.adding);
  const parent = useSessionFormContext(s => s.parent);
  const guard = useSessionFormContext(s => s.guard);
  const mirrored = useSessionFormContext(s => s.mirrored);
  const classes = useSessionStyles({});
  return (
    <main>
      <TitleBar
        title={adding ? strings.form.titleNew : strings.form.titleEdit}
        mirrored={mirrored}
        backHref={parent}
        backLabel={strings.back}
      />
      {status === 'loading' && <SkeletonRows count={2} label={strings.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error" role="alert">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'missing' && (
        <EmptyState
          title={strings.notFound}
          text={strings.notFoundText}
          action={
            <Button as="a" href="#/splits">
              {strings.toSplits}
            </Button>
          }
        />
      )}
      {status === 'ready' && <SessionForm />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
