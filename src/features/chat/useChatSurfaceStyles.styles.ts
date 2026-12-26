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
    // The drawer is outside the body, so it leaves its own room for the gesture bar (#871).
    boxSizing: 'border-box',
    paddingBottom: 'env(safe-area-inset-bottom)',
    borderTopLeftRadius: tokens.borderRadius3XLarge,
    borderTopRightRadius: tokens.borderRadius3XLarge,
    boxShadow: tokens.shadow16,
  },
  // A side panel reaches from the status bar to the gesture bar, and on a phone held sideways to a navigation bar.
  panel: {
    '--fui-Drawer--size': chatPanelWidth,
    zIndex: chatLayer,
    boxShadow: tokens.shadow16,
    boxSizing: 'border-box',
    paddingTop: 'env(safe-area-inset-top)',
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  // Physical sides on purpose: the insets are the screen's, whatever the text direction.
  panelEnd: { paddingRight: 'env(safe-area-inset-right)' },
  panelStart: { paddingLeft: 'env(safe-area-inset-left)' },
  inline: {
    '--fui-Drawer--size': chatPanelWidth,
    position: 'sticky',
    // Beside the content it is inside the padded body: it sticks below the status bar and ends above the gesture bar.
    top: 'env(safe-area-inset-top)',
    alignSelf: 'flex-start',
    height: 'calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
  },
  // The conversation (#174) fills the host that moves in here, so the composer stays at the bottom of the sheet.
  content: {
    flex: 'auto',
    minHeight: tokens.spacingVerticalNone,
    overflowY: 'auto',
    '& > .tl-ChatSurface__host': { display: 'flex', flexDirection: 'column', height: '100%' },
  },
});

export function useChatSurfaceStyles(props: { side: 'start' | 'end'; className?: string | undefined }) {
  const body = useBodyStyles();
  const classes = useStyles();
  return {
    provider: classes.provider,
    sheet: mergeClasses(chatSurfaceClassNames.root, classes.sheet, props.className),
    panel: mergeClasses(
      chatSurfaceClassNames.root,
      classes.panel,
      props.side === 'end' ? classes.panelEnd : classes.panelStart,
      props.className,
    ),
    inline: mergeClasses(chatSurfaceClassNames.root, classes.inline, props.className),
    body: mergeClasses(chatSurfaceClassNames.body, body),
    content: classes.content,
  };
}
