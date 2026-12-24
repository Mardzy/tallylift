import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const licencesClassNames = { root: 'tl-Licences' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useLicencesStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(licencesClassNames.root, root, props.className) };
}
