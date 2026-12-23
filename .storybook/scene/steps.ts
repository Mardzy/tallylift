import { within } from 'storybook/test';

/** What a play helper gets: the story's canvas, queried by role and name the way a person reads the screen. */
export interface SceneContext {
  canvas: ReturnType<typeof within>;
  canvasElement: HTMLElement;
}

/** The context for a story's `play`, which Storybook calls with `canvasElement`. */
export const sceneContext = (canvasElement: HTMLElement): SceneContext => ({
  canvas: within(canvasElement),
  canvasElement,
});
