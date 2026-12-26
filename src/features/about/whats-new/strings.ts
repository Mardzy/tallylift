export const whatsNewStrings = {
  row: "What's new",
  rowText: 'What changed in each release of TallyLift.',
  title: "What's new",
  back: 'Back',
  empty: 'There are no release notes yet. They appear here once the first release is published.',
  release: ({ version, date }: { version: string; date: string }) => `Version ${version}, ${date}`,
};
