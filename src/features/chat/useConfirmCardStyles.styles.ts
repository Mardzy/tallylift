import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const confirmCardClassNames = {
  root: 'tl-ConfirmCard',
  pill: 'tl-ConfirmCard__pill',
  title: 'tl-ConfirmCard__title',
  lines: 'tl-ConfirmCard__lines',
  buttons: 'tl-ConfirmCard__buttons',
  cancelled: 'tl-CancelledLine',
};

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: tokens.spacingVerticalS,
  boxSizing: 'border-box',
  width: '100%',
  padding: tokens.spacingHorizontalM,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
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
});

const useButtonsStyles = makeResetStyles({
  display: 'flex',
  flexWrap: 'wrap',
  gap: tokens.spacingHorizontalS,
  paddingBlockStart: tokens.spacingVerticalXS,
});

const useCancelledStyles = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  gap: tokens.spacingHorizontalM,
  boxSizing: 'border-box',
  width: '100%',
  padding: tokens.spacingHorizontalM,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  borderRadius: tokens.borderRadius2XLarge,
  color: tokens.colorNeutralForeground3,
  overflowWrap: 'anywhere',
});

export function useConfirmCardStyles(props: { className?: string | undefined }) {
  return {
    root: mergeClasses(confirmCardClassNames.root, useRootStyles(), props.className),
    title: mergeClasses(confirmCardClassNames.title, useTitleStyles()),
    lines: mergeClasses(confirmCardClassNames.lines, useLinesStyles()),
    buttons: mergeClasses(confirmCardClassNames.buttons, useButtonsStyles()),
    cancelled: mergeClasses(confirmCardClassNames.cancelled, useCancelledStyles(), props.className),
  };
}
