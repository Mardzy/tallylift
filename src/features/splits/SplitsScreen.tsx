import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DraftCard } from '../../shared/onboarding';
import { Button, SkeletonRows, TitleBar } from '../../ui';
import { AddGlyph } from './AddGlyph';
import { CurrentSplit } from './CurrentSplit';
import { SavedSplits } from './SavedSplits';
import { SessionsGroup } from './SessionsGroup';
import { SplitsDialogs } from './SplitsDialogs';
import { StartSplit } from './StartSplit';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';
import { useSplitsStyles } from './useSplitsStyles.styles';

/** Splits, at #/splits: the split Train follows, where a new one comes from, its sessions and the saved splits. */
export function SplitsScreen({ className, embedded = false }: { className?: string; embedded?: boolean }) {
  const status = useSplitsContext(s => s.status);
  const loadError = useSplitsContext(s => s.loadError);
  const failure = useSplitsContext(s => s.failure);
  const back = useSplitsContext(s => s.back);
  const mirrored = useSplitsContext(s => s.mirrored);
  const classes = useSplitsStyles({ className });
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  const add = (
    <Button as="a" href="#/splits/new" appearance="subtle" aria-label={strings.addSession} icon={<AddGlyph />} />
  );
  const Root = embedded ? 'div' : 'main';
  return (
    <Root>
      <TitleBar title={strings.title} mirrored={mirrored} actions={[add]} {...backProps} />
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
