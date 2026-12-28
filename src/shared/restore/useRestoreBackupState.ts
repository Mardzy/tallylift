import * as React from 'react';
import { readBackupZip } from '../../../lib/import-zip';
import { applyRestore, planRestore, RestoreError, type RestorePlan } from '../../../lib/restore-backup';
import type { DataFs } from '../../../lib/store/fs-store';
import { pickFile } from './pickFile';
import { strings } from './strings';

export interface RestoreOptions {
  /** The folder to restore into. */
  open: () => DataFs | Promise<DataFs>;
  /** The files are written. */
  onRestored: () => void | Promise<void>;
}

/** A backup that was read and compared, waiting for the person's yes. */
export type PendingRestore = RestorePlan & { name: string };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Pick a zip, check it, ask, then write it. Nothing is written before the yes. */
export function useRestoreBackupState({ open, onRestored }: RestoreOptions) {
  const [pending, setPending] = React.useState<PendingRestore | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  // A ref, not the state: a second click before React re-renders must still see the work running.
  const running = React.useRef(false);

  const run = React.useCallback(async (work: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setFailure(null);
    try {
      await work();
    } catch (error) {
      if (error instanceof RestoreError) {
        setFailure((error.undone ? strings.putBack : strings.partial)({ message: error.message }));
      } else {
        setFailure(strings.unreadable({ message: message(error) }));
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  const read = React.useCallback(
    (file: File) =>
      run(async () => {
        const backup = readBackupZip(new Uint8Array(await file.arrayBuffer()));
        if (!backup.ok) return setFailure(strings.errors[backup.error]);
        const result = await planRestore(await open(), backup.files);
        if (!result.ok) return setFailure(strings.nameClash({ path: result.path }));
        setPending({ ...result.plan, name: file.name });
      }),
    [open, run],
  );

  const confirm = React.useCallback(() => {
    if (!pending) return;
    setPending(null);
    void run(async () => {
      await applyRestore(await open(), pending.writes);
      await onRestored();
    });
  }, [pending, open, onRestored, run]);

  return {
    pending,
    failure,
    busy,
    pick: () => pickFile('application/zip,.zip', strings.fileLabel, file => void read(file)),
    cancel: () => setPending(null),
    confirm,
  };
}

export type RestoreBackupState = ReturnType<typeof useRestoreBackupState>;
