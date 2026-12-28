import { makeStyles, tokens } from '@fluentui/react-components';

/** Styles for a day of the calendar and the marks on it, shared with the legend. */
export const useCalendarMarkStyles = makeStyles({
  day: { minWidth: tokens.spacingHorizontalNone, paddingInline: tokens.spacingHorizontalNone },
  selected: {
    // The full text colour, not the button's grey, so the selected day's number stands out.
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1Selected,
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorBrandStroke1}`,
    outlineOffset: `calc(-1 * ${tokens.strokeWidthThick})`,
  },
  cell: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
    fontWeight: tokens.fontWeightRegular,
  },
  today: { color: tokens.colorNeutralForeground1, fontWeight: tokens.fontWeightBold, textDecorationLine: 'underline' },
  // Filled for done, dashed for planned: the two differ without colour.
  pill: {
    boxSizing: 'border-box',
    maxWidth: '100%',
    // Wraps rather than cuts: at large text "Pull A" and "Push A" must still differ (#932).
    // Three lines at most, so a long name does not stretch the week. `lh` grows with the user's text size.
    maxHeight: '3lh',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
    textAlign: 'center',
    paddingInline: tokens.spacingHorizontalXXS,
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
    borderRadius: tokens.borderRadiusCircular,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorBrandStroke1}`,
  },
  swatch: { width: tokens.spacingHorizontalXXL, height: tokens.spacingVerticalM },
  done: {
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    '@media (forced-colors: active)': { backgroundColor: 'CanvasText', color: 'Canvas' },
  },
  planned: {
    borderTopStyle: 'dashed',
    borderRightStyle: 'dashed',
    borderBottomStyle: 'dashed',
    borderLeftStyle: 'dashed',
    color: tokens.colorBrandForeground1,
  },
  none: { display: 'flex', alignItems: 'center', height: tokens.lineHeightBase100 },
  activity: {
    width: tokens.spacingHorizontalSNudge,
    height: tokens.spacingHorizontalSNudge,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralForeground3,
    '@media (forced-colors: active)': { backgroundColor: 'CanvasText' },
  },
  legend: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: tokens.spacingHorizontalL,
    color: tokens.colorNeutralForeground3,
  },
  key: { display: 'flex', alignItems: 'center', columnGap: tokens.spacingHorizontalXS },
});
