import { makeResetStyles, makeStyles, tokens } from '@fluentui/react-components';

export const coachCardClassNames = { root: 'tl-CoachCard' };

export const useCoachCardRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalS,
  padding: tokens.spacingHorizontalL,
  borderRadius: tokens.borderRadiusXLarge,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  backgroundColor: tokens.colorNeutralCardBackground,
  color: tokens.colorNeutralForeground1,
});

export const useCoachCardStyles = makeStyles({
  title: { margin: tokens.spacingVerticalNone },
  steps: {
    margin: tokens.spacingVerticalNone,
    paddingLeft: tokens.spacingHorizontalXXL,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  secondary: { color: tokens.colorNeutralForeground3 },
});
