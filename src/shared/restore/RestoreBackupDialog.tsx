import { ConfirmDialog } from '../../ui';
import { strings } from './strings';
import type { PendingRestore, RestoreBackupState } from './useRestoreBackupState';

export interface RestoreBackupDialogProps {
  restore: RestoreBackupState;
  /** The `owner/repo` the folder syncs with, or null. */
  repo?: string | null;
  /** The open folder is the sample data. */
  sample?: boolean;
  /** Left-handed mode. */
  mirrored: boolean;
}

function describe(pending: PendingRestore, repo: string | null, sample: boolean) {
  const { name, days, writes, removes, losing, replaced, added } = pending;
  const sentences = [strings.holds({ name, days })];
  sentences.push(
    writes.length === 0 ? strings.noChanges : strings.changes({ replaced, added, removing: removes.length > 0 }),
  );
  if (losing.length > 0) sentences.push(strings.losing({ dates: losing }));
  if (sample) sentences.push(strings.sample);
  else if (removes.length > 0) sentences.push(strings.removesSample);
  if (repo !== null && writes.length > 0) sentences.push(strings.repo({ repo }));
  return sentences.join(' ');
}

/** The question asked before a backup is written. */
export function RestoreBackupDialog({ restore, repo = null, sample = false, mirrored }: RestoreBackupDialogProps) {
  const { pending } = restore;
  return (
    <ConfirmDialog
      open={pending !== null}
      title={strings.title}
      text={pending ? describe(pending, repo, sample) : ''}
      cancelLabel={strings.cancel}
      confirmLabel={strings.confirm}
      danger={(pending?.replaced ?? 0) + (pending?.removes.length ?? 0) > 0}
      mirrored={mirrored}
      onCancel={restore.cancel}
      onConfirm={restore.confirm}
    />
  );
}
