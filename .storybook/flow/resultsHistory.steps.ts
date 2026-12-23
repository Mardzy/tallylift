import { expect, userEvent, waitFor } from 'storybook/test';
import { longHistory } from './longHistory';
import type { Step } from './steps';

type Canvas = Parameters<Step['run']>[0]['canvas'];
/** The month headings drawn: Results' level 2 headings, less the one for the reviews. */
const monthHeadings = (canvas: Canvas) => canvas.getAllByRole('heading', { level: 2 }).slice(1);
const reviewLinks = (canvasElement: HTMLElement) => canvasElement.querySelectorAll('a[href^="#/history/review/"]');

/**
 * What Results draws of a long history (`longHistory`: the sample plus about a year of made-up days and reviews), as
 * steps for `Flows/Results long history`: the newest three months and four reviews at first, and Show earlier adds
 * more until the oldest is drawn. The steps live here, not in `src`, because Code rule 5 keeps `await` out of `src`.
 */
export const resultsHistorySteps: Step[] = [
  {
    name: 'see the newest three months',
    run: async ({ canvas }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Dec. 2026' })).toBeVisible());
      await expect(monthHeadings(canvas)).toHaveLength(3);
      await expect(canvas.getByText(`Showing 3 of ${longHistory.months} months`)).toBeVisible();
    },
  },
  {
    name: 'show earlier months',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Show earlier months' }));
      await waitFor(() => expect(monthHeadings(canvas)).toHaveLength(6));
      await expect(canvas.getByText(`Showing 6 of ${longHistory.months} months`)).toBeVisible();
    },
  },
  {
    name: 'show the oldest month',
    run: async ({ canvas }) => {
      for (
        let press = 0;
        press < longHistory.months && canvas.queryByRole('button', { name: 'Show earlier months' });
        press++
      ) {
        await userEvent.click(canvas.getByRole('button', { name: 'Show earlier months' }));
      }
      await expect(monthHeadings(canvas)).toHaveLength(longHistory.months);
      await expect(canvas.getByRole('heading', { name: longHistory.oldestMonth })).toBeVisible();
    },
  },
  {
    name: 'show earlier reviews',
    run: async ({ canvas, canvasElement }) => {
      await expect(reviewLinks(canvasElement)).toHaveLength(4);
      await userEvent.click(canvas.getByRole('button', { name: 'Show earlier reviews' }));
      await waitFor(() => expect(reviewLinks(canvasElement)).toHaveLength(8));
      await expect(canvas.getByText(`Showing 8 of ${longHistory.reviews} reviews`)).toBeVisible();
    },
  },
];
