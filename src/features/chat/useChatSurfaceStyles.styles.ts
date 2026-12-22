import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { chatLayer, chatPanelWidth, sheetMaxHeight } from '../../ui';

export const chatSurfaceClassNames = { root: 'tl-ChatSurface', body: 'tl-ChatSurface__body' };

const useBodyStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  height: '100%',
  minHeight: tokens.spacingVerticalNone,
});

const useStyles = makeStyles({
  provider: { display: 'contents' },
  // On a desktop with classic scrollbars the sheet can end 15 px short of the right edge: Fluent's scroll lock removes
  // the page scrollbar after the sheet was sized. Phones use overlay scrollbars and are not affected.
  sheet: {
    zIndex: chatLayer,
    height: sheetMaxHeight,
    borderTopLeftRadius: tokens.borderRadius3XLarge,
    borderTopRightRadius: tokens.borderRadius3XLarge,
    boxShadow: tokens.shadow16,
  },
  panel: { '--fui-Drawer--size': chatPanelWidth, zIndex: chatLayer, boxShadow: tokens.shadow16 },
  inline: {
    '--fui-Drawer--size': chatPanelWidth,
    position: 'sticky',
    top: tokens.spacingVerticalNone,
    alignSelf: 'flex-start',
    height: '100dvh',
  },
  // The conversation (#174) fills the host that moves in here, so the composer stays at the bottom of the sheet.
  content: {
    flex: 'auto',
    minHeight: tokens.spacingVerticalNone,
    overflowY: 'auto',
    '& > .tl-ChatSurface__host': { display: 'flex', flexDirection: 'column', height: '100%' },
  },
});

export function useChatSurfaceStyles(props: { className?: string | undefined }) {
  const body = useBodyStyles();
  const classes = useStyles();
  return {
    provider: classes.provider,
    sheet: mergeClasses(chatSurfaceClassNames.root, classes.sheet, props.className),
    panel: mergeClasses(chatSurfaceClassNames.root, classes.panel, props.className),
    inline: mergeClasses(chatSurfaceClassNames.root, classes.inline, props.className),
    body: mergeClasses(chatSurfaceClassNames.body, body),
    content: classes.content,
  };
}
