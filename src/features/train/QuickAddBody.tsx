import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { SkeletonRows, TitleBar } from '../../ui';
import { useQuickAddContext } from './QuickAddContext';
import { QuickAddForm } from './QuickAddForm';
import { strings } from './strings';
import { useQuickAddStyles } from './useQuickAddStyles.styles';

/** The title bar and, under it, the form, a skeleton while the exercises load, or why they did not. */
export function QuickAddBody() {
  const status = useQuickAddContext(s => s.status);
  const loadError = useQuickAddContext(s => s.loadError);
  const mirrored = useQuickAddContext(s => s.mirrored);
  const back = useQuickAddContext(s => s.back);
  const classes = useQuickAddStyles({});
  return (
    <main>
      <TitleBar title={strings.quickAdd.title} mirrored={mirrored} backHref={back} backLabel={strings.back} />
      {status === 'loading' && <SkeletonRows count={3} label={strings.quickAdd.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error">
            <MessageBarBody role="alert">{strings.readError(loadError ?? '')}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && <QuickAddForm />}
    </main>
  );
}
