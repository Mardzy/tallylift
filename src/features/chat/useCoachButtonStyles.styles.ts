import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const coachButtonClassNames = { root: 'tl-CoachButton' };

// A pill that stands off the title band.
const useBaseClassName = makeResetStyles({
  flexShrink: '0',
  backgroundColor: tokens.colorNeutralBackground1,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  boxShadow: tokens.shadow2,
  color: tokens.colorBrandForeground1,
  borderRadius: tokens.borderRadiusCircular,
});

export function useCoachButtonStyles() {
  return mergeClasses(coachButtonClassNames.root, useBaseClassName());
}
