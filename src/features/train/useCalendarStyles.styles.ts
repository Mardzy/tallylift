import { makeStyles, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

/** Styles for the calendar screen: the month card, its grid and the day panel. */
export const useCalendarStyles = makeStyles({
  // Narrow side padding: seven days then stay 48 px wide at 360 px.
  root: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalM,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalS,
  },
  month: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  monthBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  card: {
    paddingBlock: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralCardBackground,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadius2XLarge,
  },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', rowGap: tokens.spacingVerticalXS },
  weekday: { textAlign: 'center', color: tokens.colorNeutralForeground3 },
  panel: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  actions: { display: 'flex', flexWrap: 'wrap', columnGap: tokens.spacingHorizontalS, rowGap: tokens.spacingVerticalS },
  action: { flexGrow: '1' },
  wideAction: { width: '100%' },
  form: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalM },
  text: { margin: tokens.spacingHorizontalNone },
  weekdays: { display: 'flex', flexWrap: 'wrap', columnGap: tokens.spacingHorizontalS },
  control: { minHeight: tapTarget },
  checkbox: { minHeight: tapTarget },
  // Fluent pins the box to the top: centre it and its word in the taller row.
  checkboxPart: { alignSelf: 'center' },
  muted: { color: tokens.colorNeutralForeground3 },
});
