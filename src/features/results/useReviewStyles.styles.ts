import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth, tapTarget } from '../../ui/tokens';

export const reviewClassNames = {
  root: 'tl-Review',
  head: 'tl-Review__head',
  chips: 'tl-Review__chips',
  section: 'tl-Review__section',
  blocks: 'tl-Review__blocks',
  weeks: 'tl-Review__weeks',
  week: 'tl-Review__week',
  proposals: 'tl-Review__proposals',
  proposal: 'tl-Review__proposal',
  proposalTop: 'tl-Review__proposal-top',
  report: 'tl-Review__report',
  pre: 'tl-Review__pre',
  footnote: 'tl-Review__footnote',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  maxWidth: contentMaxWidth,
  paddingInline: tokens.spacingHorizontalM,
  paddingBottom: tokens.spacingVerticalL,
  minWidth: tokens.spacingHorizontalNone,
});

const useRowBaseClassName = makeResetStyles({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalS,
  rowGap: tokens.spacingVerticalS,
});

const useColumnBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalS,
  minWidth: tokens.spacingHorizontalNone,
});

const useStyles = makeStyles({
  weeks: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    listStyleType: 'none',
    margin: tokens.spacingVerticalNone,
    padding: tokens.spacingVerticalNone,
  },
  week: {
    display: 'grid',
    gridColumn: '1 / -1',
    gridTemplateColumns: 'subgrid',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalM,
  },
  blocks: { margin: tokens.spacingVerticalNone, paddingInlineStart: tokens.spacingHorizontalXL },
  proposal: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalS,
    minWidth: tokens.spacingHorizontalNone,
  },
  why: { color: tokens.colorNeutralForeground2 },
  pre: {
    overflowX: 'auto',
    // A long report line scrolls inside the block and does not widen the page.
    maxWidth: '100%',
    margin: tokens.spacingVerticalNone,
    padding: tokens.spacingHorizontalM,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground1,
  },
  // The accordion is a flex item: without this it grows to the report's longest line and widens the page.
  reportAccordion: { minWidth: tokens.spacingHorizontalNone },
  reportButton: { minHeight: tapTarget },
  footnote: { color: tokens.colorNeutralForeground3 },
});

/** Every class the review's pieces share, from one place: base layouts and the few variants. */
export function useReviewStyles() {
  const root = useRootBaseClassName();
  const row = useRowBaseClassName();
  const column = useColumnBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(reviewClassNames.root, root),
    head: mergeClasses(reviewClassNames.head, column),
    chips: mergeClasses(reviewClassNames.chips, row),
    section: mergeClasses(reviewClassNames.section, column),
    blocks: mergeClasses(reviewClassNames.blocks, classes.blocks),
    weeks: mergeClasses(reviewClassNames.weeks, column, classes.weeks),
    week: mergeClasses(reviewClassNames.week, classes.week),
    proposals: mergeClasses(reviewClassNames.proposals, column),
    proposal: mergeClasses(reviewClassNames.proposal, classes.proposal),
    proposalTop: mergeClasses(reviewClassNames.proposalTop, row),
    why: classes.why,
    pre: mergeClasses(reviewClassNames.pre, classes.pre),
    reportButton: classes.reportButton,
    reportAccordion: classes.reportAccordion,
    footnote: mergeClasses(reviewClassNames.footnote, classes.footnote),
  };
}
