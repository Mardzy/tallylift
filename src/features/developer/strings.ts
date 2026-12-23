export const strings = {
  flagsTitle: 'Feature flags',
  flagsLead:
    'Unfinished features that have landed but are hidden. Turning one on changes this device only, and the feature may not work yet.',
  flagsLabel: 'Feature flags on this device',
  flagMeta: ({ description, issue, defaultOn }: { description: string; issue: number; defaultOn: boolean }) =>
    `${description}. Issue #${issue}, ${defaultOn ? 'on' : 'off'} by default.`,
  reset: 'Reset all to defaults',
  exampleTitle: 'Flag example',
  exampleBody: 'This screen is behind the flagExample feature flag. You see it because the flag is on on this device.',
  back: 'Back',
};
