import type { Decorator } from '@storybook/react-vite';
import { useState } from 'react';
import { Shell } from '../../src/app/shell';
import { clearDraft, saveDraft, type Draft } from '../../src/shared/onboarding';

/**
 * The story's render for a screen story: the app (navigation and screen) drawn at the route `withScreen` set. Stories in
 * `src/features` cannot import `app/`, so they take this from the harness.
 */
export const renderApp = () => <Shell />;

function DraftSeed({ draft, children }: { draft: Draft | null; children: React.ReactNode }) {
  // Saved in the first render, after the seed outside it cleared the keys and before the builder reads them.
  useState(() => (draft ? saveDraft(draft) : clearDraft()));
  return <>{children}</>;
}

/**
 * The split builder opens on this draft; null starts a new one. Put it before `withScreen` in `decorators`, so it runs
 * inside the seed (decorators listed first are innermost).
 */
export const withDraft =
  (draft: Draft | null): Decorator =>
  (Story, context) => (
    <DraftSeed key={context.id} draft={draft}>
      <Story />
    </DraftSeed>
  );
