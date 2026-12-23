import { cleanup, render } from '@testing-library/react';
import { composeStories, setProjectAnnotations } from '@storybook/react-vite';
import type { Meta } from '@storybook/react-vite';
import type { ComponentType } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import * as previewAnnotations from '../.storybook/preview';

// Renders every story under src/ with Storybook's portable stories, so a story that stops rendering fails CI in the
// unit job instead of rotting unseen. Play functions are not run: journeys belong to Playwright.
//
// Scope: a smoke test. Rendering is synchronous, so async or Suspense content that throws after the first commit
// fails only if it surfaces as an unhandled error. happy-dom has no layout or CSS, so visuals are not checked, and
// console errors (act or prop warnings) are not checked. `.storybook/flow` is left out on purpose: its stories
// are play-only and render an empty fragment, and the flow stories are being replaced by per-screen stories.
setProjectAnnotations(previewAnnotations);

type StoryModule = { default: Meta } & Record<string, unknown>;

/** Stories that cannot render without a browser, with the reason. Empty until a spike shows one. */
const SKIPPED: Record<string, string> = {};

const modules = import.meta.glob<StoryModule>('/src/**/*.stories.{ts,tsx}', { eager: true });

type Case = [id: string, Story: ComponentType];

function cases(): Case[] {
  const found: Case[] = [];
  for (const [file, module] of Object.entries(modules)) {
    const stories = composeStories(module as never) as Record<string, ComponentType>;
    for (const [name, Story] of Object.entries(stories)) found.push([`${file.replace(/^\/src\//, '')}#${name}`, Story]);
  }
  return found;
}

describe('stories render', () => {
  // Fluent's motion cancels its animations on unmount, and happy-dom rejects a cancel. Without `animate` Fluent
  // skips the animation, as it does in a browser that lacks it.
  const animate = Element.prototype.animate;
  beforeAll(() => {
    Reflect.deleteProperty(Element.prototype, 'animate');
  });
  afterAll(() => {
    Element.prototype.animate = animate;
  });
  afterEach(cleanup);

  it('finds story files', () => {
    expect(Object.keys(modules).length).toBeGreaterThan(0);
    expect(cases().length).toBeGreaterThanOrEqual(Object.keys(modules).length);
  });

  it.each(cases().filter(([id]) => !(id in SKIPPED)))('renders %s', (_id, Story) => {
    expect(() => render(<Story />)).not.toThrow();
  });

  it('gets at least one story from every story file', () => {
    const files = new Set(cases().map(([id]) => id.split('#')[0]));
    expect(files.size).toBe(Object.keys(modules).length);
  });

  it('keeps the skip list to real stories', () => {
    const ids = cases().map(([id]) => id);
    for (const id of Object.keys(SKIPPED)) expect(ids, id).toContain(id);
  });
});
