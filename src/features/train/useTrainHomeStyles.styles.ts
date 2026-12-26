import { makeStyles, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

/** Styles for the title row, the cards above the workout, and the Up next card. */
export const useTrainHomeStyles = makeStyles({
  heading: { display: 'flex', alignItems: 'center', columnGap: tokens.spacingHorizontalM },
  headingMirrored: { flexDirection: 'row-reverse' },
  card: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalS,
    padding: tokens.spacingHorizontalL,
    backgroundColor: tokens.colorNeutralCardBackground,
    borderRadius: tokens.borderRadius2XLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  /** Added to `card` for what is next: an accent top edge. */
  featured: { borderTopWidth: tokens.strokeWidthThickest, borderTopColor: tokens.colorBrandStroke1 },
  hint: {
    margin: tokens.spacingHorizontalNone,
    padding: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralCardBackground,
    borderInlineStartWidth: tokens.strokeWidthThickest,
    borderInlineStartStyle: 'solid',
    borderInlineStartColor: tokens.colorBrandStroke1,
  },
  title: { margin: tokens.spacingHorizontalNone },
  text: { margin: tokens.spacingHorizontalNone },
  muted: { color: tokens.colorNeutralForeground3 },
  actions: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalM },
  stack: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalM },
  plan: { margin: tokens.spacingHorizontalNone, paddingInlineStart: tokens.spacingHorizontalXL },
  sheetList: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  upcomingList: {
    listStyleType: 'none',
    margin: tokens.spacingHorizontalNone,
    padding: tokens.spacingHorizontalNone,
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalS,
  },
  upcomingRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
    minHeight: tapTarget,
  },
  upcomingActions: { display: 'flex' },
  upcomingLabel: { minWidth: tokens.spacingHorizontalNone },
  planControl: { minHeight: tapTarget },
  sessionButton: { width: '100%', justifyContent: 'space-between' },
});
