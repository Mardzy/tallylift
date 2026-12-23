import { expect, userEvent } from 'storybook/test';
import { GOOD_TOKEN, PUBLIC_REPO } from './fakeGitHub';
import { sceneContext } from './steps';

/**
 * For the GitHub setup form's `play`: fill the repository and a token, then Connect, so the form shows what GitHub or
 * the app says about that token. One entry, not a journey; the `await`s live here because Code rule 5 keeps them out
 * of `src` files.
 */
export const connectWithToken =
  (token: string, message: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
    const { canvas } = sceneContext(canvasElement);
    await userEvent.type(await canvas.findByLabelText('Repository'), 'me/training');
    await userEvent.type(canvas.getByLabelText('Token'), token);
    await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(message);
  };

/** For the setup form's `play`: the fake's public repository, so Connect stops at the public-repository warning. */
export const connectPublicRepository = async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
  const { canvas } = sceneContext(canvasElement);
  await userEvent.type(await canvas.findByLabelText('Repository'), PUBLIC_REPO);
  await userEvent.type(canvas.getByLabelText('Token'), GOOD_TOKEN);
  await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));
  await expect(await canvas.findByRole('button', { name: 'Connect anyway' })).toBeVisible();
};
