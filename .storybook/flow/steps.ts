import { within } from 'storybook/test';

/** What a step gets: the story's canvas, queried by role and name the way a person reads the screen. */
export interface FlowContext {
  canvas: ReturnType<typeof within>;
  canvasElement: HTMLElement;
}

export interface Step {
  /** For the Interactions panel and the error when it fails. */
  name: string;
  run: (ctx: FlowContext) => Promise<void> | void;
}

/** The context for a story's `play`, which Storybook calls with `canvasElement`. */
export const flowContext = (canvasElement: HTMLElement): FlowContext => ({
  canvas: within(canvasElement),
  canvasElement,
});

/**
 * Run `steps` from the start up to and including `upTo` (a step name). A flow story's `play` calls it with its own
 * step's name, so the story shows the screen at that step and each story is reproducible alone.
 */
export async function replay(canvasElement: HTMLElement, steps: Step[], upTo: string): Promise<void> {
  const last = steps.findIndex(step => step.name === upTo);
  if (last < 0) throw new Error(`Flow has no step "${upTo}"`);
  const ctx = flowContext(canvasElement);
  for (const step of steps.slice(0, last + 1)) {
    try {
      await step.run(ctx);
    } catch (error) {
      throw new Error(`Step "${step.name}" failed: ${error instanceof Error ? error.message : String(error)}`, {
        cause: error,
      });
    }
  }
}
