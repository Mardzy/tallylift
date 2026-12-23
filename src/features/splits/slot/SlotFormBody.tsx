import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../../shared/forms';
import { Button, EmptyState, SkeletonRows, TitleBar } from '../../../ui';
import { slotStrings as strings } from '../strings';
import { SlotForm } from './SlotForm';
import { useSlotFormContext } from './SlotFormContext';
import { useSlotFormStyles } from './useSlotFormStyles.styles';

/** Add exercise or Edit exercise: the title bar and, once the session is read, the form. */
export function SlotFormBody() {
  const status = useSlotFormContext(s => s.status);
  const loadError = useSlotFormContext(s => s.loadError);
  const adding = useSlotFormContext(s => s.adding);
  const parent = useSlotFormContext(s => s.parent);
  const guard = useSlotFormContext(s => s.guard);
  const mirrored = useSlotFormContext(s => s.mirrored);
  const classes = useSlotFormStyles({});
  return (
    <main>
      <TitleBar
        title={adding ? strings.titleNew : strings.titleEdit}
        mirrored={mirrored}
        backHref={parent}
        backLabel={strings.back}
      />
      {status === 'loading' && <SkeletonRows count={3} label={strings.loading} className={classes.root} />}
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
            <Button as="a" href={parent}>
              {strings.toSession}
            </Button>
          }
        />
      )}
      {status === 'ready' && <SlotForm />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
