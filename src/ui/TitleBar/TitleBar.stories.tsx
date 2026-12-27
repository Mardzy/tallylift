import { Button } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { TitleBar } from '.';

const text = { add: 'Add', more: 'More' };

const actions: [React.ReactNode, React.ReactNode] = [
  <Button key="add" appearance="subtle" icon={<StoryGlyph />} aria-label={text.add} />,
  <Button key="more" appearance="subtle" icon={<StoryGlyph />} aria-label={text.more} />,
];

/**
 * The top of every screen: Back when there is a parent, the title (the page's one h1, `Title2` in
 * Barlow Condensed), and up to two 48 px icon actions at the end. It sits on the tinted title band, with the content as
 * a rounded sheet over it. An icon-only Back or action button needs an `aria-label`. Compact (one line,
 * `Subtitle1`) in phone landscape.
 */
const meta = {
  title: 'ui/TitleBar',
  component: TitleBar,
  tags: ['autodocs'],
  args: { title: 'Title' },
} satisfies Meta<typeof TitleBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

export const WithBackAndActions: Story = { args: { backHref: '#', backLabel: 'Back', actions } };

export const Compact: Story = { args: { backHref: '#', backLabel: 'Back', actions, compact: true } };

/** Left-handed mode: Back on the right, actions on the left. */
export const Mirrored: Story = { args: { backHref: '#', backLabel: 'Back', actions, mirrored: true } };

/** In a pane beside another bar that holds the page's h1, the title is an h2. */
export const SecondaryHeading: Story = { args: { backHref: '#', backLabel: 'Back', level: 'h2' } };

/** Without the tinted band: a second bar under another one, over the detail pane of two. */
export const WithoutBand: Story = { args: { level: 'h2', band: false, actions } };
