import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

export const disclaimerNoticeClassNames = {
  root: 'tl-DisclaimerNotice',
  section: 'tl-DisclaimerNotice-section',
  header: 'tl-DisclaimerNotice-header',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalXS,
  padding: tokens.spacingHorizontalM,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  borderRadius: tokens.borderRadiusLarge,
  backgroundColor: tokens.colorNeutralBackground2,
});

const useSectionBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalXXS,
  paddingBlock: tokens.spacingVerticalS,
});

/** Fluent's own header height wins over a reset class, so this is an atomic style that mergeClasses can order. */
const useHeaderStyles = makeStyles({ header: { minHeight: tapTarget } });

export function useDisclaimerNoticeStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const section = useSectionBaseClassName();
  const { header } = useHeaderStyles();
  return {
    root: mergeClasses(disclaimerNoticeClassNames.root, root, props.className),
    section: mergeClasses(disclaimerNoticeClassNames.section, section),
    header: mergeClasses(disclaimerNoticeClassNames.header, header),
  };
}
