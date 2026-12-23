import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const licencesClassNames = { root: 'tl-Licences', text: 'tl-Licences__text' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useTextBaseClassName = makeResetStyles({
  listStyleType: 'none',
  paddingBlock: tokens.spacingVerticalS,
  paddingInline: tokens.spacingHorizontalM,
  color: tokens.colorNeutralForeground2,
});

// makeStyles, not a reset class: Fluent's Text sets its own white-space, and only atomic classes win over it.
const useTextBodyStyles = makeStyles({
  body: { display: 'block', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
});

export function useLicencesStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const text = useTextBaseClassName();
  const textBody = useTextBodyStyles().body;
  return { root: mergeClasses(licencesClassNames.root, root, props.className), text, textBody };
}
