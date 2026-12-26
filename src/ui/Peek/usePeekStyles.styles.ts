import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { breakpointMedium, dialogMaxHeight, sheetMaxHeight } from '../tokens';

export const peekClassNames = { root: 'tl-Peek' };

const useStyles = makeStyles({
  surface: {
    // The surface owns no padding: the header and the scrolling body do.
    padding: tokens.spacingVerticalNone,
    overflow: 'hidden',
    maxHeight: dialogMaxHeight,
    boxShadow: tokens.shadow16,
    borderRadius: tokens.borderRadius3XLarge,
    // Under 600 px it is a bottom sheet: full width, stuck to the bottom, square at the bottom edge.
    [`@media (max-width: calc(${breakpointMedium} - 1px))`]: {
      width: '100%',
      maxWidth: '100%',
      maxHeight: sheetMaxHeight,
      marginTop: 'auto',
      marginBottom: tokens.spacingVerticalNone,
      // The content ends above the gesture bar (#871).
      paddingBottom: 'env(safe-area-inset-bottom)',
      borderBottomLeftRadius: tokens.borderRadiusNone,
      borderBottomRightRadius: tokens.borderRadiusNone,
    },
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    maxHeight: dialogMaxHeight,
    minHeight: tokens.spacingVerticalNone,
    padding: tokens.spacingVerticalNone,
    [`@media (max-width: calc(${breakpointMedium} - 1px))`]: {
      maxHeight: `calc(${sheetMaxHeight} - env(safe-area-inset-bottom))`,
    },
    rowGap: tokens.spacingVerticalNone,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalS,
    paddingInlineStart: tokens.spacingHorizontalL,
    paddingInlineEnd: tokens.spacingHorizontalS,
    paddingTop: tokens.spacingVerticalS,
  },
  headerMirrored: { flexDirection: 'row-reverse' },
  title: {
    flex: 'auto',
    margin: tokens.spacingVerticalNone,
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase500,
    minWidth: tokens.spacingHorizontalNone,
    overflowWrap: 'anywhere',
  },
  content: {
    flex: 'auto',
    minHeight: tokens.spacingVerticalNone,
    overflowY: 'auto',
    paddingBottom: tokens.spacingVerticalL,
    // A swipe down over the content must not pull the page behind it.
    overscrollBehavior: 'contain',
  },
});

export function usePeekStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const classes = useStyles();
  return {
    surface: mergeClasses(peekClassNames.root, classes.surface, props.className),
    body: classes.body,
    header: mergeClasses(classes.header, props.mirrored && classes.headerMirrored),
    title: classes.title,
    content: classes.content,
  };
}
