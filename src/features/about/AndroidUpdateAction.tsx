import * as React from 'react';
import { ProgressBar } from '@fluentui/react-components';
import { formatMegabytes } from '../../shared/android-update/formatMegabytes';
import type { AndroidUpdate } from '../../shared/android-update/useAndroidUpdateState';
import { Button } from '../../ui';
import { androidUpdateStrings as t } from './strings';

const label = {
  idle: t.update,
  downloading: t.downloading,
  verifying: t.verifying,
  syncing: t.syncing,
  installing: t.installing,
  done: t.done,
} as const;

/** The "Update now" button on Android, Open settings beside it when the permission is off, and the download progress. */
export function AndroidUpdateAction({ android, version }: { android: AndroidUpdate; version: string }) {
  const { step, progress, error } = android;
  const update = React.useCallback(() => android.install(version), [android, version]);
  const downloading = step === 'downloading';
  return (
    <>
      <Button appearance="primary" disabled={step !== 'idle'} onClick={update}>
        {label[step]}
      </Button>
      {error === 'permission' && step === 'idle' && <Button onClick={android.openSettings}>{t.openSettings}</Button>}
      {downloading && (
        // Outside any announcement: TalkBack would read every tick. The button label says what is happening.
        <div aria-live="off">
          <ProgressBar
            aria-label={t.progressLabel}
            {...(progress.total > 0
              ? {
                  value: progress.received,
                  max: progress.total,
                  'aria-valuetext': t.downloadingOf({
                    received: formatMegabytes(progress.received),
                    total: formatMegabytes(progress.total),
                  }),
                }
              : {})}
          />
        </div>
      )}
    </>
  );
}
