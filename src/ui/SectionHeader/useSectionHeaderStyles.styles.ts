import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { numberFont } from '../tokens';

export const sectionHeaderClassNames = { root: 'tl-SectionHeader' };

const useStyles = makeStyles({
  root: {
    margin: tokens.spacingVerticalNone,
    paddingTop: tokens.spacingVerticalM,
    paddingBottom: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalL,
    color: tokens.colorNeutralForeground1,
    fontFamily: numberFont,
    fontWeight: tokens.fontWeightBold,
  },
});

export function useSectionHeaderStyles(props: { className?: string | undefined }) {
  const classes = useStyles();
  return mergeClasses(sectionHeaderClassNames.root, classes.root, props.className);
}
