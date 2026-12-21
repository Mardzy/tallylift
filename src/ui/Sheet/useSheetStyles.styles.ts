import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { sheetMaxHeight } from '../tokens';

export const sheetClassNames = { root: 'tl-Sheet' };

const useStyles = makeStyles({
  drawer: {
    height: 'auto',
    maxHeight: sheetMaxHeight,
    borderTopLeftRadius: tokens.borderRadius3XLarge,
    borderTopRightRadius: tokens.borderRadius3XLarge,
    boxShadow: tokens.shadow16,
  },
  dialog: { borderRadius: tokens.borderRadius3XLarge, boxShadow: tokens.shadow16, maxHeight: sheetMaxHeight },
  body: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: tokens.spacingVerticalNone,
    overflowY: 'auto',
    paddingInline: tokens.spacingHorizontalL,
    paddingTop: tokens.spacingVerticalL,
  },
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
    title: classes.title,
    dialogTitle: classes.dialogTitle,
    content: classes.content,
  };
}
