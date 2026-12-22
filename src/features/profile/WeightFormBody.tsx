import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../shared/forms';
import { SkeletonRows, TitleBar } from '../../ui';
import { strings } from './strings';
import { useWeightFormStyles } from './useWeightFormStyles.styles';
import { WeightForm } from './WeightForm';
import { useWeightFormContext } from './WeightFormContext';

const PARENT = '#/profile';

/** Add or Edit bodyweight, at #/profile/weight/:date. Back and Cancel both go up to Profile. */
export function WeightFormBody() {
  const status = useWeightFormContext(s => s.status);
  const loadError = useWeightFormContext(s => s.loadError);
  const editing = useWeightFormContext(s => s.editing);
  const guard = useWeightFormContext(s => s.guard);
  const mirrored = useWeightFormContext(s => s.mirrored);
  const classes = useWeightFormStyles({});
  const { weightForm } = strings;
  return (
    <main>
      <TitleBar
        title={editing ? weightForm.editTitle : weightForm.addTitle}
        mirrored={mirrored}
        backHref={PARENT}
        backLabel={strings.back}
      />
      {status === 'loading' && <SkeletonRows count={2} label={strings.loading} className={classes.root} />}
      {(status === 'failed' || status === 'missing') && (
        <div className={classes.root}>
          <MessageBar intent="error">
            <MessageBarBody>{status === 'failed' ? loadError : weightForm.missing}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && <WeightForm back={PARENT} />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
