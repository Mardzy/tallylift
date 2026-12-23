import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const splitsClassNames = { root: 'tl-Splits', group: 'tl-Splits__group', saved: 'tl-Splits__saved' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useGroupBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalS,
});

const useSavedBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalXS,
});

export function useSplitsStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const group = useGroupBaseClassName();
  const saved = useSavedBaseClassName();
  return {
    root: mergeClasses(splitsClassNames.root, root, props.className),
    group: mergeClasses(splitsClassNames.group, group),
    saved: mergeClasses(splitsClassNames.saved, saved),
  };
}
