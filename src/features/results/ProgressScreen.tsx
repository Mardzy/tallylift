import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { EmptyState, SkeletonRows } from '../../ui';
import { RecordList } from './RecordList';
import { VolumeWeeks } from './VolumeWeeks';
import { useProgressContext } from './progressContext';
import { strings } from './strings';
import { useProgressStyles } from './useProgressStyles.styles';

const SKELETON_ROWS = 4;

/** Personal records or weekly sets per muscle: loading rows, an error, the empty state or the lists. */
export function ProgressScreen() {
  const view = useProgressContext(s => s.view);
  const loading = useProgressContext(s => s.loading);
  const error = useProgressContext(s => s.error);
  const empty = useProgressContext(s => s.empty);
  const classes = useProgressStyles();
  if (error !== null) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>{strings.error(error)}</MessageBarBody>
      </MessageBar>
    );
  }
  if (loading) return <SkeletonRows count={SKELETON_ROWS} label={strings.progressLoading} />;
  if (empty) return <EmptyState title={strings.noSetsTitle} text={strings.noSetsText} />;
  return (
    <section className={classes.root} aria-label={strings[view]}>
      {view === 'records' ? <RecordList /> : <VolumeWeeks />}
    </section>
  );
}
