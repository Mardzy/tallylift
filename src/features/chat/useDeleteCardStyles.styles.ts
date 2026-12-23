import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const deleteCardClassNames = {
  root: 'tl-DeleteCard',
  title: 'tl-DeleteCard__title',
  lines: 'tl-DeleteCard__lines',
  buttons: 'tl-DeleteCard__buttons',
  delete: 'tl-DeleteCard__delete',
};

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: tokens.spacingVerticalS,
  boxSizing: 'border-box',
  width: '100%',
  padding: tokens.spacingHorizontalM,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorStatusDangerBorder1}`,
  borderRadius: tokens.borderRadius2XLarge,
  overflowWrap: 'anywhere',
});

const useTitleStyles = makeResetStyles({ margin: tokens.spacingVerticalNone });

const useLinesStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingHorizontalNone,
  listStyleType: 'none',
  color: tokens.colorNeutralForeground3,
});

const useButtonsStyles = makeResetStyles({
  display: 'flex',
  flexWrap: 'wrap',
  gap: tokens.spacingHorizontalS,
  paddingBlockStart: tokens.spacingVerticalXS,
});

/** Delete is an outline button in the danger colours, never the accent fill. */
const useDeleteStyles = makeStyles({
  delete: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
    ':hover': {
      color: tokens.colorStatusDangerForeground1,
      borderTopColor: tokens.colorStatusDangerBorder1,
      borderRightColor: tokens.colorStatusDangerBorder1,
      borderBottomColor: tokens.colorStatusDangerBorder1,
      borderLeftColor: tokens.colorStatusDangerBorder1,
    },
  },
});

export function useDeleteCardStyles(props: { className?: string | undefined }) {
  const classes = useDeleteStyles();
  return {
    root: mergeClasses(deleteCardClassNames.root, useRootStyles(), props.className),
    title: mergeClasses(deleteCardClassNames.title, useTitleStyles()),
    lines: mergeClasses(deleteCardClassNames.lines, useLinesStyles()),
    buttons: mergeClasses(deleteCardClassNames.buttons, useButtonsStyles()),
    delete: mergeClasses(deleteCardClassNames.delete, classes.delete),
  };
}
