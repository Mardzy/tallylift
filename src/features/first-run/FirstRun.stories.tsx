import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderApp, withDraft } from '../../../.storybook/scene/appScreens';
import { withScreen } from '../../../.storybook/scene/screen';
import { exampleDraft } from '../../shared/onboarding';

/**
 * First run on a fresh install (no data folder, health notice not yet agreed) and the split builder on the sample
 * data, each story the app opened on one screen. Clicking through them is Playwright's.
 */
const meta = {
  title: 'Screens/First run',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  render: renderApp,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** A fresh install opens on the welcome: what TallyLift is, the health notice and Get started. */
export const Welcome: Story = {
  decorators: [withScreen({ route: 'today', freshInstall: true })],
};

/** The builder's first step, how you want to train. */
export const BuilderHowToTrain: Story = {
  decorators: [withDraft(null), withScreen({ route: 'build' })],
};

/** The builder's second step: the full body example copied into sessions to edit. */
export const BuilderEditSessions: Story = {
  decorators: [withDraft(exampleDraft('full-body')), withScreen({ route: 'build' })],
};

/** The builder's last step: sets per muscle group round the split, what is missing and Start this split. */
export const BuilderCheck: Story = {
  decorators: [withDraft({ ...exampleDraft('upper-lower-4'), step: 'check' }), withScreen({ route: 'build' })],
};

/** The guide to popular splits the builder links to, one card per example. */
export const PopularSplits: Story = {
  decorators: [withScreen({ route: 'splits/~popular' })],
};
