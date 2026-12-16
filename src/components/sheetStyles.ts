import { makeStyles, shorthands, tokens } from '@fluentui/react-components';
import { displayFont } from '../theme';

/** Column headings for the sets (set 3 only shows when the session has one). */
export const SET_LABELS = ['Set 1', 'Set 2', 'Set 3'] as const;

/** Under this width the table gives way to PhoneSession. */
export const PHONE = '@media (max-width: 640px)';

// Styles for the session table, shared by SessionSheet, ExerciseRow and SetCell.
// Fluent's Table gives the semantics and focus handling; these give it the printed-sheet look.
export const useSheetStyles = makeStyles({
  sheet: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: '14px',
    boxShadow: '0 1px 2px rgba(0,0,0,.08),0 8px 24px rgba(0,0,0,.06)',
    overflow: 'hidden',
    [PHONE]: { display: 'none' },
  },
  scroll: { overflowX: 'auto' },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    tableLayout: 'auto',
    [PHONE]: { display: 'block' },
  },
  head: { [PHONE]: { display: 'none' } },
  body: { [PHONE]: { display: 'block' } },
  headRow: { borderBottom: `2px solid ${tokens.colorNeutralForeground1}` },
  th: {
    font: '600 14px/1.2 Barlow, sans-serif',
    color: tokens.colorNeutralForeground3,
    textAlign: 'left',
    padding: '16px 18px',
    whiteSpace: 'nowrap',
  },
  thButton: { minHeight: 0 },

  row: {
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    ':last-child': { borderBottom: 0 },
    ':hover': { backgroundColor: 'transparent', color: tokens.colorNeutralForeground1 },
    ':active': { backgroundColor: 'transparent', color: tokens.colorNeutralForeground1 },
    [PHONE]: { display: 'block', padding: '16px 16px 10px' },
  },
  done: {
    '& > td:first-child': { boxShadow: `inset 4px 0 0 ${tokens.colorPaletteGreenForeground1}` },
    [PHONE]: {
      boxShadow: `inset 4px 0 0 ${tokens.colorPaletteGreenForeground1}`,
      '& > td:first-child': { boxShadow: 'none' },
    },
  },

  // Every cell
  td: {
    padding: '18px',
    verticalAlign: 'top',
    height: 'auto',
    [PHONE]: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      gap: '12px',
      padding: '6px 0',
      ':empty': { display: 'none' },
      '::before': { content: 'attr(data-l)', fontSize: '14px', color: tokens.colorNeutralForeground3, flex: 'none' },
    },
  },
  // The exercise cell: name, then equipment and the L/R pill
  exerciseCell: { [PHONE]: { display: 'block', paddingBottom: '8px', '::before': { content: 'none' } } },
  name: { font: `700 22px/1.15 ${displayFont}` },
  tag: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px',
    fontSize: '14px',
    color: tokens.colorNeutralForeground3,
    marginTop: '6px',
  },
  side: {
    fontSize: '12px',
    fontWeight: 600,
    color: tokens.colorNeutralForeground3,
    backgroundColor: tokens.colorNeutralBackground6,
    borderRadius: '999px',
    padding: '1px 9px',
    whiteSpace: 'nowrap',
    height: 'auto',
    ...shorthands.borderColor('transparent'),
  },
  // Previous
  prev: { fontSize: '15px', color: tokens.colorNeutralForeground3, whiteSpace: 'nowrap' },
  prevSets: { color: tokens.colorNeutralForeground1, fontWeight: 600 },
  prevDate: { display: 'block', fontSize: '13px' },
  // A set
  setCell: { [PHONE]: { flexWrap: 'wrap', '& > div': { textAlign: 'right' } } },
  set: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    whiteSpace: 'nowrap',
    [PHONE]: { justifyContent: 'flex-end' },
  },
  kg: { font: `800 30px/1 ${displayFont}`, fontVariantNumeric: 'tabular-nums' },
  unit: {
    font: '600 15px Barlow, sans-serif',
    fontStyle: 'normal',
    color: tokens.colorNeutralForeground3,
    marginLeft: '2px',
  },
  reps: {
    font: '600 16px Barlow, sans-serif',
    backgroundColor: tokens.colorNeutralBackground6,
    borderRadius: '6px',
    padding: '2px 8px',
  },
  note: {
    display: 'block',
    fontSize: '13px',
    color: tokens.colorNeutralForeground3,
    marginTop: '6px',
    whiteSpace: 'normal',
    maxWidth: '16em',
    [PHONE]: { textAlign: 'right' },
  },
  did: {
    display: 'inline-block',
    marginTop: '8px',
    fontWeight: 600,
    fontSize: '14px',
    color: tokens.colorPaletteGreenForeground1,
  },
});
