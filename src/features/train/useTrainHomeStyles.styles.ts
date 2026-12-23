import { makeStyles, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

/** Styles for the title row, the cards above the workout, the Up next card and the week in the Pick a day sheet. */
export const useTrainHomeStyles = makeStyles({
  heading: { display: 'flex', alignItems: 'center', columnGap: tokens.spacingHorizontalM },
  headingMirrored: { flexDirection: 'row-reverse' },
  card: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalS,
    padding: tokens.spacingHorizontalL,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadius2XLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  hint: {
    margin: tokens.spacingHorizontalNone,
    padding: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralBackground1,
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
  week: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    columnGap: tokens.spacingHorizontalXS,
  },
  weekDay: { minWidth: tokens.spacingHorizontalNone, paddingInline: tokens.spacingHorizontalNone },
  weekDayToday: { fontWeight: tokens.fontWeightBold },
  weekCell: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  dot: {
    width: tokens.spacingHorizontalS,
    height: tokens.spacingHorizontalS,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorBrandBackground,
  },
  dotHidden: { backgroundColor: 'transparent' },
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
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalM,
    minHeight: tapTarget,
  },
  planControl: { minHeight: tapTarget },
  sessionButton: { width: '100%', justifyContent: 'space-between' },
});
