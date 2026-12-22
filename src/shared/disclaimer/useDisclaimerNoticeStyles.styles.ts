import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const disclaimerNoticeClassNames = { root: 'tl-DisclaimerNotice' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalXS,
  padding: tokens.spacingHorizontalM,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  borderRadius: tokens.borderRadiusLarge,
  backgroundColor: tokens.colorNeutralBackground2,
});

export function useDisclaimerNoticeStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(disclaimerNoticeClassNames.root, root, props.className) };
}
