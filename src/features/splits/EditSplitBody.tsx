import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../shared/forms';
import { SkeletonRows, TitleBar } from '../../ui';
import { EditSplitForm } from './EditSplitForm';
import { useEditSplitContext } from './EditSplitContext';
import { strings } from './strings';
import { PARENT } from './useEditSplitState';
import { useEditSplitStyles } from './useEditSplitStyles.styles';

/** The Edit split screen: the title bar and, once the split is read, the form. */
export function EditSplitBody() {
  const status = useEditSplitContext(s => s.status);
  const loadError = useEditSplitContext(s => s.loadError);
  const guard = useEditSplitContext(s => s.guard);
  const mirrored = useEditSplitContext(s => s.mirrored);
  const classes = useEditSplitStyles({});
  return (
    <main>
      <TitleBar title={strings.edit.title} mirrored={mirrored} backHref={PARENT} backLabel={strings.back} />
      {status === 'loading' && <SkeletonRows count={3} label={strings.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error" role="alert">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && <EditSplitForm />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
