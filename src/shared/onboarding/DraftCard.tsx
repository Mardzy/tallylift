import { Body1, Subtitle2 } from '@fluentui/react-components';
import * as React from 'react';
import { clearDraft, useDraftStep } from './useOnboardingStore';
import { Button, ConfirmDialog } from '../../ui';
import { useSettingsStore } from '../settings';
import { draftStrings as strings } from './strings';
import { useDraftCardStyles } from './useDraftCardStyles.styles';

/** Shown on Train and Splits while a split is half set up: pick it up where it was left, or throw it away. */
export function DraftCard() {
  const c = useDraftCardStyles();
  const step = useDraftStep();
  const mirrored = useSettingsStore(s => s.leftHanded);
  const [confirm, setConfirm] = React.useState(false);
  const ask = React.useCallback(() => setConfirm(true), []);
  const cancel = React.useCallback(() => setConfirm(false), []);
  const discard = React.useCallback(() => {
    setConfirm(false);
    clearDraft();
  }, []);
  if (step === null) return null;
  return (
    <section className={c.card} aria-label={strings.draft}>
      <Subtitle2 as="h2" className={c.title}>
        {strings.title}
      </Subtitle2>
      <Body1>{strings.text(step)}</Body1>
      <div className={c.actions}>
        <Button as="a" href="#/build" appearance="primary">
          {strings.continue}
        </Button>
        <Button onClick={ask}>{strings.discard}</Button>
      </div>
      <ConfirmDialog
        open={confirm}
        title={strings.discardTitle}
        text={strings.discardText}
        cancelLabel={strings.cancel}
        confirmLabel={strings.discardConfirm}
        danger
        mirrored={mirrored}
        onCancel={cancel}
        onConfirm={discard}
      />
    </section>
  );
}
