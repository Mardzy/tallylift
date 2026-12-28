import type { BackupError } from '../../../lib/import-zip';

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export const strings = {
  row: 'Restore from a backup',
  hint: 'Loads a zip you saved earlier.',
  fileLabel: 'Backup zip',
  title: 'Restore this backup?',
  confirm: 'Restore',
  cancel: 'Cancel',
  holds: ({ name, days }: { name: string; days: number }) => `${name} holds ${count(days, 'day')} of training.`,
  changes: ({ replaced, added }: { replaced: number; added: number }) => {
    const parts = [
      ...(replaced > 0 ? [`${count(replaced, 'file')} will be replaced with the backup's copy`] : []),
      ...(added > 0 ? [`${count(added, 'file')} will be added`] : []),
    ];
    return `${parts.join(' and ')}. Files that aren't in the backup are kept.`;
  },
  noChanges: "Everything in it is already here, so your files won't change.",
  sample: 'Your backup opens in place of the sample data.',
  repo: ({ repo }: { repo: string }) =>
    `The restored files are sent to ${repo} at the next sync and replace its copies. Files only in the repository are kept. If the repository changed, or a day would lose logged sets, sync may hold that file and ask you.`,
  done: 'Backup restored',
  errors: {
    not_a_zip: "That file isn't a zip, or it's cut short. Nothing was changed.",
    damaged: 'That zip is damaged. Nothing was changed.',
    not_a_backup:
      "That isn't a TallyLift backup. Choose a zip made by Export my data, exactly as it was saved. Nothing was changed.",
    unsafe_path: 'That zip holds a file name that points outside the data folder. Nothing was changed.',
  } satisfies Record<BackupError, string>,
  nameClash: ({ path }: { path: string }) =>
    `That backup holds two names that differ only in capitals or punctuation (${path}), and this device may treat them as one. Nothing was changed.`,
  unreadable: ({ message }: { message: string }) => `Not restored: ${message}`,
  putBack: ({ message }: { message: string }) => `Not restored: ${message}. Your files are as they were.`,
  partial: ({ message }: { message: string }) =>
    `The restore stopped part way: ${message}. Some files may have changed. Try restoring again.`,
};
