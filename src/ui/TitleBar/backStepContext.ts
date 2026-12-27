import * as React from 'react';
import { createContext, useContextSelector } from '@fluentui/react-context-selector';

/** Takes over Back when it can: steps back in history to `href` and returns true, or false to follow the link. */
export type BackStep = (href: string) => boolean;

const BackContext = createContext<BackStep | undefined>(undefined);

/** The app's way of going up, provided by the shell, so Back does not add a history entry (#937). */
export function TitleBarBackStep({ step, children }: { step: BackStep; children: React.ReactNode }) {
  return React.createElement(BackContext.Provider, { value: step }, children);
}

export const useTitleBarBackStep = () => useContextSelector(BackContext, step => step);
