import type * as React from 'react';
import { useSettings } from '../../shared/settings';
import { ChatAssembly } from './ChatAssembly';
import { ChatProvider } from './ChatContext';
import { ChatSurface } from './ChatSurface';
import { useChatFrameStyles } from './useChatFrameStyles.styles';
import type { ChatEnv } from './useChatState';
import { useChatInlineOpen } from './useChatSurfaceState';
import { useOpenCoachEvent } from './useOpenCoachEvent';

/**
 * The screens, with the AI coach's surface mounted once beside them, outside the router, with the conversation in it once the data folder is open. From 1440 px an open panel
 * narrows the screens; below that it overlays them.
 */
export function ChatFrame({ children, env }: { children: React.ReactNode; env?: ChatEnv | null }) {
  const beside = useChatInlineOpen();
  useOpenCoachEvent();
  const { leftHanded } = useSettings();
  const classes = useChatFrameStyles({ beside, mirrored: leftHanded });
  return (
    <div className={classes.root}>
      <div className={classes.content}>{children}</div>
      {env ? (
        <ChatProvider env={env}>
          <ChatAssembly />
        </ChatProvider>
      ) : (
        <ChatSurface />
      )}
    </div>
  );
}
