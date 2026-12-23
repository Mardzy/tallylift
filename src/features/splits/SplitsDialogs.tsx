import * as React from 'react';
import { ConfirmDialog } from '../../ui';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';

/** The questions before a split is paused, replaced or deleted. */
export function SplitsDialogs() {
  const confirming = useSplitsContext(s => s.confirming);
  const mirrored = useSplitsContext(s => s.mirrored);
  const cancel = useSplitsContext(s => s.cancel);
  const setStatus = useSplitsContext(s => s.setStatus);
  const activate = useSplitsContext(s => s.activate);
  const remove = useSplitsContext(s => s.remove);
  const kind = confirming?.kind ?? null;
  const file = confirming && 'file' in confirming ? confirming.file : '';
  const pause = React.useCallback(() => void setStatus('paused'), [setStatus]);
  const end = React.useCallback(() => void setStatus('ended'), [setStatus]);
  const use = React.useCallback(() => void activate(file), [activate, file]);
  const del = React.useCallback(() => void remove(file), [remove, file]);
  return (
    <>
      <ConfirmDialog
        open={kind === 'pause'}
        title={strings.pauseTitle}
        text={strings.pauseText}
        cancelLabel={strings.cancel}
        confirmLabel={strings.pause}
        mirrored={mirrored}
        onCancel={cancel}
        onConfirm={pause}
      />
      <ConfirmDialog
        open={kind === 'end'}
        title={strings.endTitle}
        text={strings.endText}
        cancelLabel={strings.cancel}
        confirmLabel={strings.end}
        danger
        mirrored={mirrored}
        onCancel={cancel}
        onConfirm={end}
      />
      <ConfirmDialog
        open={kind === 'use'}
        title={strings.useTitle}
        text={strings.useText}
        cancelLabel={strings.cancel}
        confirmLabel={strings.use}
        mirrored={mirrored}
        onCancel={cancel}
        onConfirm={use}
      />
      <ConfirmDialog
        open={kind === 'delete'}
        title={strings.deleteTitle}
        text={strings.deleteText}
        cancelLabel={strings.cancel}
        confirmLabel={strings.delete}
        danger
        mirrored={mirrored}
        onCancel={cancel}
        onConfirm={del}
      />
    </>
  );
}
