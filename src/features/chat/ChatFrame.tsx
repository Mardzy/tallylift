import type * as React from 'react';
import { useSettings } from '../../shared/settings';
import { ChatSurface } from './ChatSurface';
import { useChatFrameStyles } from './useChatFrameStyles.styles';
import { useChatInlineOpen } from './useChatSurfaceState';

/**
 * The screens, with the AI coach's surface mounted once beside them, outside the router. From 1440 px an open panel
 * narrows the screens; below that it overlays them.
 */
export function ChatFrame({ children }: { children: React.ReactNode }) {
  const beside = useChatInlineOpen();
  const { leftHanded } = useSettings();
  const classes = useChatFrameStyles({ beside, mirrored: leftHanded });
  return (
    <div className={classes.root}>
      <div className={classes.content}>{children}</div>
      <ChatSurface />
    </div>
  );
}
