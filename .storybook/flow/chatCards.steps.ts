import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { CannedReply } from '../../src/shared/testing/chatMock';
import { coach, send } from './chat.steps';
import type { Step } from './steps';

/** The whole page: the AI coach is a drawer, drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

const LAT_PULLDOWN = 'Underhand Lat Pulldown';

/** Open the AI coach from Train's … menu, by keyboard: Fluent's menu throws on a mouseover as its popover unmounts. */
const openFromTrain: Step = {
  name: 'open the AI coach',
  run: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Pull A' })).toBeVisible());
    canvas.getByRole('button', { name: 'More actions' }).focus();
    await userEvent.keyboard('{Enter}');
    const item = await page(canvasElement).findByRole('menuitem', { name: 'AI coach' });
    item.focus();
    await userEvent.keyboard('{Enter}');
    const drawer = await coach(canvasElement);
    await waitFor(async () =>
      expect(await drawer.findByRole('heading', { name: 'What did you do, or what do you need?' })).toBeVisible(),
    ); // the drawer fades in
  },
};

/** Log set 1 on Train, so the AI coach has a set to correct or delete. */
const logFirstSet: Step = {
  name: 'log the first set on Train',
  run: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Pull A' })).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Log set 1' }));
    await expect(await canvas.findByRole('button', { name: 'Edit set 1' })).toBeVisible();
  },
};

/** A message sent, then the card (a group) it waits on. */
const askForCard = (name: string, text: string, card: string | RegExp, shows?: string): Step => ({
  name,
  run: async ({ canvasElement }) => {
    await send(canvasElement, text);
    const drawer = await coach(canvasElement);
    const group = await drawer.findByRole('group', { name: card });
    await expect(group).toBeVisible();
    if (shows) await expect(group).toHaveTextContent(shows);
  },
});

/** A button on the open card, pressed. */
const press = (
  name: string,
  button: string,
  card: string | RegExp,
  then: (drawer: ReturnType<typeof within>) => Promise<void>,
): Step => ({
  name,
  run: async ({ canvasElement }) => {
    const drawer = await coach(canvasElement);
    await userEvent.click(
      within(await drawer.findByRole('group', { name: card })).getByRole('button', { name: button }),
    );
    await then(drawer);
  },
});

const CANCELLED = /Cancelled, nothing changed/;

// The confirm card: "same as last time" typed no numbers, so 77 kg × 7 waits for Apply.
const SAME = /77 kg × 7/;
export const confirmReplies = (after: string): CannedReply[] => [
  { tools: [['log_sets', { sets: [{ load: 77, reps: 7 }] }]] },
  { text: after },
];
const askSame = askForCard('ask for the same as last time', 'same as last time', SAME, "You didn't type these numbers");

/** Steps for `Flows/AI coach cards`: the confirm card, Log it. */
export const confirmSteps: Step[] = [
  openFromTrain,
  askSame,
  press('log it', 'Log it', SAME, async drawer => {
    await expect(await drawer.findByText('Logged.')).toBeVisible();
    await expect(await drawer.findByRole('status')).toHaveTextContent('77 kg × 7');
  }),
];

/** The confirm card, Cancel. */
export const confirmCancelSteps: Step[] = [
  openFromTrain,
  askSame,
  press('cancel', 'Cancel', SAME, async drawer => {
    await expect(await drawer.findByText('Okay, left it.')).toBeVisible();
    await expect(await drawer.findByRole('status')).toHaveTextContent(CANCELLED);
  }),
];

// Correct and delete a set: the first set of the first exercise is logged on Train first.
export const correctReplies: CannedReply[] = [
  {
    tools: [['edit_set', { exercise: LAT_PULLDOWN, set: 1, expected: { load: 62.5, reps: 8 }, reps: 10 }]],
  },
  { text: 'Changed it.' },
];
export const deleteReplies = (after: string): CannedReply[] => [
  { tools: [['delete_set', { exercise: LAT_PULLDOWN, set: 1 }]] },
  { text: after },
];
const askDelete = askForCard('ask to delete the set', 'Delete the last set', 'Delete set 1?', LAT_PULLDOWN);

/** Correct a set: "the first set was 10" is saved at once, with Undo. */
export const correctSteps: Step[] = [
  logFirstSet,
  openFromTrain,
  {
    name: 'correct the set',
    run: async ({ canvasElement }) => {
      await send(canvasElement, 'The first set was 10');
      const drawer = await coach(canvasElement);
      await expect(await drawer.findByText('Changed it.')).toBeVisible();
      await expect(await drawer.findByRole('status')).toHaveTextContent('× 10');
      await expect(await drawer.findByRole('button', { name: /^Undo/ })).toBeVisible();
    },
  },
];

/** Delete a set: the delete card, then Delete and Undo. */
export const deleteSteps: Step[] = [
  logFirstSet,
  openFromTrain,
  askDelete,
  press('delete it', 'Delete', 'Delete set 1?', async drawer => {
    await expect(await drawer.findByText('Deleted it.')).toBeVisible();
    await expect(await drawer.findByRole('status')).toHaveTextContent(/^Deleted /);
  }),
  {
    name: 'undo the delete',
    run: async ({ canvasElement }) => {
      const drawer = await coach(canvasElement);
      await userEvent.click(await drawer.findByRole('button', { name: /^Undo/ }));
      await expect(await drawer.findByText('Undone')).toBeVisible();
    },
  },
];

/** Delete a set, Cancel. */
export const deleteCancelSteps: Step[] = [
  logFirstSet,
  openFromTrain,
  askDelete,
  press('cancel the delete', 'Cancel', 'Delete set 1?', async drawer => {
    await expect(await drawer.findByText('Left it.')).toBeVisible();
    await expect(await drawer.findByRole('status')).toHaveTextContent(`Delete set 1? · Cancelled, nothing changed`);
  }),
];

// The batch card: 32 writes in one message, 20 apply and 12 wait on one card.
const WRITES = 32;
const BATCH_CARD = '12 more changes';
export const batchReplies: CannedReply[] = [
  {
    tools: Array.from({ length: WRITES }, () => [
      'log_sets',
      { exercise: 'Cable Curl', sets: [{ load: 80, reps: 8 }] },
    ]),
  },
  { text: 'Done.' },
];
const askMany: Step = {
  name: 'ask for 32 sets',
  run: async ({ canvasElement }) => {
    await send(canvasElement, 'Log 80 for 8, again and again');
    const drawer = await coach(canvasElement);
    const card = await drawer.findByRole('group', { name: BATCH_CARD }, { timeout: 10_000 });
    await expect(card).toHaveTextContent('Needs your OK');
    await expect(within(card).getAllByRole('listitem')).toHaveLength(12);
    await expect(drawer.getAllByRole('status')).toHaveLength(20);
  },
};

/** Steps for `Flows/AI coach cards`: the 20-write batch card, Apply and one Undo. */
export const batchSteps: Step[] = [
  openFromTrain,
  askMany,
  press('apply the rest', 'Apply', BATCH_CARD, async drawer => {
    await expect(await drawer.findByText('Done.')).toBeVisible();
    await expect(await drawer.findByText('12 changes applied')).toBeVisible();
  }),
  {
    name: 'undo the 12',
    run: async ({ canvasElement }) => {
      const drawer = await coach(canvasElement);
      await userEvent.click(await drawer.findByRole('button', { name: 'Undo 12 changes' }));
      await expect(await drawer.findByText('Undone')).toBeVisible();
    },
  },
];

/** The batch card, Cancel. */
export const batchCancelSteps: Step[] = [
  openFromTrain,
  askMany,
  press('cancel the rest', 'Cancel', BATCH_CARD, async drawer => {
    await expect(await drawer.findByText('Done.')).toBeVisible();
    await expect(drawer.getAllByRole('status').at(-1)).toHaveTextContent(CANCELLED);
  }),
];
