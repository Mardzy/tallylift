import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DirtyGuardDialog } from '../../shared/forms';
import { SkeletonRows, TitleBar } from '../../ui';
import { strings } from './strings';
import { useMeasurementFormStyles } from './useMeasurementFormStyles.styles';
import { MeasurementForm } from './MeasurementForm';
import { useMeasurementFormContext } from './MeasurementFormContext';

const PARENT = '#/profile';

/** Add or Edit measurements, at #/profile/measurements/:date. Back and Cancel both go up to Profile. */
export function MeasurementFormBody() {
  const status = useMeasurementFormContext(s => s.status);
  const loadError = useMeasurementFormContext(s => s.loadError);
  const editing = useMeasurementFormContext(s => s.editing);
  const guard = useMeasurementFormContext(s => s.guard);
  const mirrored = useMeasurementFormContext(s => s.mirrored);
  const classes = useMeasurementFormStyles({});
  const { measurementForm } = strings;
  return (
    <main>
      <TitleBar
        title={editing ? measurementForm.editTitle : measurementForm.addTitle}
        mirrored={mirrored}
        backHref={PARENT}
        backLabel={strings.back}
      />
      {status === 'loading' && <SkeletonRows count={2} label={strings.loading} className={classes.root} />}
      {(status === 'failed' || status === 'missing') && (
        <div className={classes.root}>
          <MessageBar intent="error">
            <MessageBarBody>{status === 'failed' ? loadError : measurementForm.missing}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && <MeasurementForm back={PARENT} />}
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
