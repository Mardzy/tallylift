import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const whatsNewClassNames = { root: 'tl-WhatsNew' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useWhatsNewStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(whatsNewClassNames.root, root, props.className) };
}
