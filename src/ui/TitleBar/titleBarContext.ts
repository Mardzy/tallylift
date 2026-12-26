import * as React from 'react';
import { createContext, useContextSelector } from '@fluentui/react-context-selector';

const Context = createContext<React.ReactNode>(undefined);

/**
 * A button the app puts at the end of every page title bar (the AI coach's). The shell provides it around the screens.
 * Only the bar with the page's h1 shows it, so a screen with two panes has one.
 */
export function TitleBarGlobalAction({ action, children }: { action: React.ReactNode; children: React.ReactNode }) {
  return React.createElement(Context.Provider, { value: action }, children);
}

export const useTitleBarGlobalAction = () => useContextSelector(Context, action => action);
