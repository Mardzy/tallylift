import type * as React from 'react';
import Page from '../../Page';

/** A screen's frame until its feature moves to `TitleBar`: the page. The shell draws Back (none from 1024 px on AI coach). */
export function CoachPage({ title, children }: { title: string; children: React.ReactNode }) {
  return <Page title={title}>{children}</Page>;
}
