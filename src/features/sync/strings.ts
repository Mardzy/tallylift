export const strings = {
  title: 'GitHub sync',
  back: 'Back',
  statusLabel: 'Sync status',
  /** The repository line: "owner/repo · branch". */
  repo: ({ owner, repo, branch }: { owner: string; repo: string; branch: string }) => `${owner}/${repo} · ${branch}`,
  status: {
    conflicts: (count: number) => `${count} ${count === 1 ? 'file needs' : 'files need'} you to pick a copy.`,
    pending: (count: number) => `${count} ${count === 1 ? 'change' : 'changes'} waiting to sync.`,
    synced: 'Everything is synced.',
    syncing: 'Syncing…',
    lastSynced: (when: string) => `Last synced ${when}.`,
    neverSynced: 'Not synced yet.',
  },
  conflicts: {
    heading: 'Files that need a choice',
    help: "Pick which copy to use. If you keep GitHub's, this device's copy is set aside below so you can put it back.",
    title: (file: string) => `${file} wasn't synced`,
    reason: 'Changed on GitHub and here, on the same lines.',
    keepMine: 'Keep mine',
    keepTheirs: "Keep GitHub's",
    /** The button names spoken to a screen reader, with the file they apply to. */
    keepMineFor: (file: string) => `Keep mine, ${file}`,
    keepTheirsFor: (file: string) => `Keep GitHub's, ${file}`,
  },
  copies: {
    heading: 'Set-aside copies',
    help: "This device's versions you replaced with GitHub's. Only on this device.",
    label: ({ file, when }: { file: string; when: string }) => `${file}, set aside ${when}`,
    putBack: 'Put back',
    delete: 'Delete',
    putBackFor: (file: string) => `Put back, ${file}`,
    deleteFor: (file: string) => `Delete, ${file}`,
  },
  syncNow: 'Sync now',
  disconnect: 'Disconnect',
  confirm: {
    title: 'Disconnect GitHub?',
    cancel: 'Cancel',
    confirm: 'Disconnect',
    clean: 'The token is removed from this device. Your data on GitHub is not changed.',
    waiting: (count: number) =>
      `${count} ${count === 1 ? "change hasn't" : "changes haven't"} synced yet. They stay on this device and sync when you connect this repository again. The token is removed.`,
  },
  /** Shown when the connected repository is public, on the sync screen. */
  publicRepo: {
    title: 'This repository is public',
    text: 'Anyone can read your workouts, bodyweight and measurements, and every earlier version. Make the repository private in its GitHub settings, or disconnect.',
  },
  failed: 'That did not work. Try again.',
  syncFailed: 'The sync did not run. Try again.',
  /** The row on Settings that opens the sync screen. */
  settingsLink: {
    title: 'GitHub sync',
    text: 'Status, conflicts and Disconnect',
    checkUpdates: 'Check for updates when syncing',
    checkUpdatesHint:
      'After a sync, asks GitHub, at most once a day, whether a newer version of TallyLift is out. Nothing else is sent.',
  },
  setup: {
    title: 'Sync with GitHub',
    lead: 'Keep your log in the same private GitHub repository as your coach plugin data, so your phone, laptop and coach chats all see it.',
    /** Above the form when it opens from inside the app, where a data folder is already in use. */
    inAppNote:
      "The app will show the repository's data instead of what you see now. Your current files stay on this device, are not deleted and are not copied to GitHub.",
    repository: 'Repository',
    repositoryPlaceholder: 'owner/training',
    branch: 'Branch',
    token: 'Token',
    tokenHintBefore: 'Make a ',
    tokenLink: 'fine-grained token',
    tokenHintAfter:
      ' that can reach your repository, with Contents: Read and write. Reaching only that repository is the safest choice, but any fine-grained token with that permission works. Use a private repository: your profile, bodyweight and measurements are synced too, and GitHub keeps every earlier version. The token is stored only on this device and never written to your data. Need help? See the ',
    guideLink: 'step-by-step guide',
    guideAfter: '.',
    connect: 'Connect',
    connectAnyway: 'Connect anyway',
    /** Shown instead of connecting when the repository is public; Connect anyway then connects. */
    publicRepo: {
      title: 'This repository is public',
      text: 'Anyone can read your workouts, bodyweight and measurements, and every earlier version. Make the repository private in its GitHub settings and connect again, or connect anyway.',
    },
    /** Linux without a Secret Service (#716). */
    noSecretService:
      'This computer has no secret service running (such as GNOME Keyring or KWallet), so TallyLift has nowhere safe to keep the token. Nothing was saved. Start one and try again.',
    connecting: 'Connecting…',
    back: 'Back',
  },
};
