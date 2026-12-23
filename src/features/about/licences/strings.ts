export const licenceStrings = {
  row: 'Open-source licences',
  rowText: 'The licences of the software TallyLift includes. Works offline.',
  title: 'Open-source licences',
  back: 'Back',
  intro:
    'TallyLift is open source under the MIT licence. It includes software from other projects. Each licence below requires its notice to be shown with the app.',
  groupHeader: ({ licence, count }: { licence: string; count: number }) =>
    `${licence}, ${count === 1 ? '1 package' : `${count} packages`}`,
  packages: 'Used by',
  packageName: ({ name, version }: { name: string; version: string }) => `${name} ${version}`,
  text: 'Licence text',
  withoutFile: 'Licence files not shipped in the package',
  withoutFileText: ({ licence }: { licence: string }) => `${licence}, see the project page for its licence text`,
  openProject: 'Opens in your browser',
};
