import { FluentProvider, InlineDrawer, OverlayDrawer } from '@fluentui/react-components';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { sessionTheme } from '../../theme';
import { useBackToClose } from '../../ui/useBackToClose';
import useDarkMode from '../../useDarkMode';
import { ChatBody } from './ChatBody';
import { ChatSurfaceProvider } from './ChatSurfaceContext';
import { strings } from './strings';
import { useChatSurfaceState } from './useChatSurfaceState';
import { useChatSurfaceStyles } from './useChatSurfaceStyles.styles';

export interface ChatSurfaceProps {
  /** The transcript and composer. Rendered once, so they survive a resize across a breakpoint. */
  children?: React.ReactNode;
  /** Whether there are messages: shows New conversation. */
  hasMessages?: boolean;
  onNewConversation?: () => void;
  className?: string;
}

const noop = () => undefined;

/**
 * The AI coach's surface: a bottom sheet under 600 px, a side panel over the content from 600 px, and from 1440 px
 * a panel beside the content. It opens and closes from `useChatStore`.
 */
export function ChatSurface({ children, hasMessages = false, onNewConversation = noop, className }: ChatSurfaceProps) {
  const { isOpen, mode, mirrored, close, onOpenChange } = useChatSurfaceState();
  const classes = useChatSurfaceStyles({ side: mirrored ? 'start' : 'end', className });
  // Beside the content (inline) it is a page region, not an overlay: Back leaves the page.
  useBackToClose(isOpen && mode !== 'inline', close);
  const dark = useDarkMode();
  const [host] = React.useState(() => {
    const el = document.createElement('div');
    el.className = 'tl-ChatSurface__host';
    return el;
  });
  const value = React.useMemo(
    () => ({ mirrored, hasMessages, onNewConversation, close }),
    [mirrored, hasMessages, onNewConversation, close],
  );
  const position = mode === 'sheet' ? 'bottom' : mirrored ? 'start' : 'end';
  const body = <ChatBody host={host} className={classes.body} contentClassName={classes.content} />;
  return (
    <FluentProvider theme={sessionTheme(undefined, dark)} className={classes.provider}>
      <ChatSurfaceProvider value={value}>
        {mode === 'inline' ? (
          <InlineDrawer
            open={isOpen}
            position={position}
            aria-label={strings.title}
            data-surface={mode}
            data-side={position}
            className={classes.inline}
          >
            {body}
          </InlineDrawer>
        ) : (
          <OverlayDrawer
            open={isOpen}
            onOpenChange={onOpenChange}
            position={position}
            modalType={mode === 'sheet' ? 'modal' : 'non-modal'}
            aria-label={strings.title}
            data-surface={mode}
            data-side={position}
            className={mode === 'sheet' ? classes.sheet : classes.panel}
          >
            {body}
          </OverlayDrawer>
        )}
        {/* Always mounted, so the conversation survives Close; the host moves into the drawer while it is open. */}
        {createPortal(children, host)}
      </ChatSurfaceProvider>
    </FluentProvider>
  );
}
