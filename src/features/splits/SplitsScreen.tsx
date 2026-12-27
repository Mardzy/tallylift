import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DraftCard } from '../../shared/onboarding';
import { SkeletonRows } from '../../ui';
import { CurrentSplit } from './CurrentSplit';
import { SavedSplits } from './SavedSplits';
import { SessionsGroup } from './SessionsGroup';
import { SplitsDialogs } from './SplitsDialogs';
import { StartSplit } from './StartSplit';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';
import { SplitsTitleBar } from './SplitsTitleBar';
import { useSplitsStyles } from './useSplitsStyles.styles';

/** Splits, at #/splits: the split Train follows, where a new one comes from, its sessions and the saved splits. */
export function SplitsScreen({ className, embedded = false }: { className?: string; embedded?: boolean }) {
  const status = useSplitsContext(s => s.status);
  const loadError = useSplitsContext(s => s.loadError);
  const failure = useSplitsContext(s => s.failure);
  const back = useSplitsContext(s => s.back);
  const mirrored = useSplitsContext(s => s.mirrored);
  const classes = useSplitsStyles({ className });
  const Root = embedded ? 'div' : 'main';
  return (
    <Root>
      {!embedded && <SplitsTitleBar back={back} mirrored={mirrored} />}
      {status === 'loading' && <SkeletonRows count={4} label={strings.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error" role="alert">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'ready' && (
        <div className={classes.root}>
          <DraftCard />
          <CurrentSplit />
          {failure && (
            <MessageBar intent="error" role="alert">
              <MessageBarBody>{failure}</MessageBarBody>
            </MessageBar>
          )}
          <StartSplit />
          <SessionsGroup />
          <SavedSplits />
        </div>
      )}
      <SplitsDialogs />
    </Root>
  );
}
