import * as React from 'react';
import { ProgressBar } from '@fluentui/react-components';
import { formatMegabytes } from '../../shared/android-update/formatMegabytes';
import type { AndroidUpdate } from '../../shared/android-update/useAndroidUpdateState';
import { Button } from '../../ui';
import { androidUpdateStrings as t } from './strings';

/** The "Update now" button on Android, and its progress while the update downloads. */
export function AndroidUpdateAction({ android, version }: { android: AndroidUpdate; version: string }) {
  const { step, progress, error } = android;
  const busy = step !== 'idle';
  const update = React.useCallback(() => android.install(version), [android, version]);
  if (error === 'permission') {
    return (
      <Button appearance="primary" onClick={android.openSettings}>
        {t.openSettings}
      </Button>
    );
  }
  return (
    <>
      <Button appearance="primary" disabled={busy} onClick={update}>
        {step === 'downloading'
          ? t.downloading
          : step === 'verifying'
            ? t.verifying
            : step === 'installing'
              ? t.installing
              : t.update}
      </Button>
      {step === 'downloading' && progress.total > 0 && (
        <ProgressBar
          aria-label={t.progressLabel}
          aria-valuetext={t.downloadingOf({
            received: formatMegabytes(progress.received),
            total: formatMegabytes(progress.total),
          })}
          value={progress.received}
          max={progress.total}
        />
      )}
    </>
  );
}
