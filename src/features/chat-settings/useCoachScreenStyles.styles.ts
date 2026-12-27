import { makeResetStyles, makeStyles, tokens } from '@fluentui/react-components';

export const coachScreenClassNames = { root: 'tl-CoachScreen', form: 'tl-CoachScreen__form' };

export const useCoachScreenRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalL,
});

export const useCoachScreenStyles = makeStyles({
  secondary: { color: tokens.colorNeutralForeground3 },
  note: { display: 'block', marginTop: tokens.spacingVerticalS, marginBottom: tokens.spacingVerticalNone },
  modelGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalNone,
    padding: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusXLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralCardBackground,
  },
  modelLabel: { display: 'flex', flexDirection: 'column' },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
    borderRadius: tokens.borderRadiusXLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralCardBackground,
  },
});
