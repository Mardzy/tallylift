import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { dialogMaxHeight, sheetMaxHeight } from '../tokens';

export const sheetClassNames = { root: 'tl-Sheet' };

const useStyles = makeStyles({
  drawer: {
    height: 'auto',
    // Fluent sizes a bottom drawer at 100vw, which includes a classic scrollbar: fill the page instead.
    width: '100%',
    maxHeight: sheetMaxHeight,
    // The buttons stay above the gesture bar (#871).
    boxSizing: 'border-box',
    paddingBottom: 'env(safe-area-inset-bottom)',
    borderTopLeftRadius: tokens.borderRadius3XLarge,
    borderTopRightRadius: tokens.borderRadius3XLarge,
    boxShadow: tokens.shadow16,
  },
  dialog: {
    borderRadius: tokens.borderRadius3XLarge,
    boxShadow: tokens.shadow16,
    maxHeight: dialogMaxHeight,
    // The sticky action row has a square background: clip it to the rounded corners.
    overflow: 'hidden',
    // The body owns the padding, so it can fill the dialog's height and scroll inside it.
    padding: tokens.spacingVerticalNone,
  },
  dialogBody: { maxHeight: dialogMaxHeight },
  body: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: tokens.spacingVerticalNone,
    overflowY: 'auto',
    paddingInline: tokens.spacingHorizontalL,
    paddingTop: tokens.spacingVerticalL,
  },
  // In the drawer the body is a flex item that would shrink to its content: fill the drawer instead.
  drawerBody: { alignSelf: 'stretch', boxSizing: 'border-box' },
  title: {
    margin: tokens.spacingVerticalNone,
    paddingBottom: tokens.spacingVerticalM,
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase500,
  },
  dialogTitle: { paddingBottom: tokens.spacingVerticalM },
  content: { flex: 'auto' },
});

export function useSheetStyles(props: { className?: string | undefined }) {
  const classes = useStyles();
  return {
    drawer: mergeClasses(sheetClassNames.root, classes.drawer, props.className),
    dialog: mergeClasses(sheetClassNames.root, classes.dialog, props.className),
    body: classes.body,
    dialogBody: mergeClasses(classes.body, classes.dialogBody),
    drawerBody: mergeClasses(classes.body, classes.drawerBody),
    title: classes.title,
    dialogTitle: classes.dialogTitle,
    content: classes.content,
  };
}
