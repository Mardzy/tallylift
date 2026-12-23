import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { flowDecorators, flowParameters } from './decorators';
import { flowContext, replay, type Step } from './steps';

/**
 * Proves the flow harness (#235): the real app opens on Train, on the sample data, with the clock at 2026-12-11 09:00.
 * Not a screen's story: a flow writes its own steps and this one only checks the ground they stand on.
 */
const meta = {
  title: 'Flows/Harness',
  decorators: flowDecorators,
  parameters: { ...flowParameters },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const steps: Step[] = [
  {
    name: 'opens on the sample data',
    run: async ({ canvas }) => {
      await waitFor(() =>
        expect(canvas.getByRole('heading', { level: 3 })).toHaveTextContent('Underhand Lat Pulldown'),
      );
    },
  },
  {
    name: 'stands on the frozen day',
    run: async () => {
      await expect(new Date().toISOString().slice(0, 10)).toBe('2026-12-11');
      await expect(location.hash).toBe('#/today');
    },
  },
];

/** The app starts from the sample data: today's planned session is open. */
export const SampleData: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'opens on the sample data'),
};

/** Every earlier step runs again, so this story stands alone. */
export const FrozenClock: Story = {
  play: async ({ canvasElement }) => {
    await replay(canvasElement, steps, 'stands on the frozen day');
    await expect(flowContext(canvasElement).canvas.getByRole('main')).toBeInTheDocument();
  },
};
