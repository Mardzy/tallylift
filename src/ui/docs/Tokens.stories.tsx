import { Body1, Caption1, Subtitle2, Title2, Title3, tokens } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  barHeightVar,
  bottomBarHeight,
  bottomBarSpace,
  breakpointLarge,
  breakpointMedium,
  compactActionRowMax,
  buttonHeight,
  contentMaxWidth,
  detailMaxWidth,
  iconTileColours,
  iconTileGlyphs,
  ICON_TILE_COLOURS,
  iconTileSize,
  listPaneWidth,
  railWidth,
  sidebarWidth,
  tapTarget,
} from '../tokens';
import { TokenTable, type TokenRow } from './TokenTable';
import { tokenName } from './TokenTable/tokenName';

// Plain story text, in one place: lint keeps literals out of JSX.
const text = {
  screenTitle: 'Screen title',
  section: 'Section header',
  body: 'Row title, body',
  caption: 'Row secondary text, hints',
  number: 'Weight and reps in the entry, timer',
  headings: { role: 'Role', token: 'Token', value: 'Value' },
  labels: {
    colour: 'Colour',
    type: 'Type',
    size: 'Size and space',
    constants: 'Constants',
    tile: 'Icon tile',
    glyph: 'Icon glyph',
  },
};

const colour = (role: string, token: string): TokenRow => ({ role, value: token });

const COLOUR_ROWS: TokenRow[] = [
  colour('Page background', tokens.colorNeutralBackground2),
  colour('Surface (cards, list groups, bars)', tokens.colorNeutralBackground1),
  colour('Surface hover', tokens.colorNeutralBackground1Hover),
  colour('Surface pressed', tokens.colorNeutralBackground1Pressed),
  colour('Text', tokens.colorNeutralForeground1),
  colour('Secondary text', tokens.colorNeutralForeground2),
  colour('Tertiary text', tokens.colorNeutralForeground3),
  colour('Stroke', tokens.colorNeutralStroke1),
  colour('Divider', tokens.colorNeutralStroke2),
  colour('Accent', tokens.colorBrandBackground),
  colour('Text on accent', tokens.colorNeutralForegroundOnBrand),
  colour('Accent text', tokens.colorBrandForeground1),
  colour('Link', tokens.colorBrandForegroundLink),
  colour('Success', tokens.colorStatusSuccessForeground1),
  colour('Warning text', tokens.colorStatusWarningForeground1),
  colour('Warning background', tokens.colorStatusWarningBackground1),
  colour('Danger text', tokens.colorStatusDangerForeground1),
  colour('Danger background', tokens.colorStatusDangerBackground1),
  colour('Selected segment fill', tokens.colorNeutralBackgroundInverted),
  colour('Selected segment text', tokens.colorNeutralForegroundInverted),
  colour('Focus ring', tokens.colorStrokeFocus2),
];

const pair = (size: string, line: string) => `${size} / ${line}`;

const TYPE_ROWS: TokenRow[] = [
  {
    role: <Title3>{text.screenTitle}</Title3>,
    value: pair(tokens.fontSizeBase600, tokens.lineHeightBase600),
    name: 'Title3: fontSizeBase600 / lineHeightBase600',
  },
  {
    role: <Subtitle2>{text.section}</Subtitle2>,
    value: pair(tokens.fontSizeBase400, tokens.lineHeightBase400),
    name: 'Subtitle2: fontSizeBase400 / lineHeightBase400',
  },
  {
    role: <Body1>{text.body}</Body1>,
    value: pair(tokens.fontSizeBase300, tokens.lineHeightBase300),
    name: 'Body1: fontSizeBase300 / lineHeightBase300',
  },
  {
    role: <Caption1>{text.caption}</Caption1>,
    value: pair(tokens.fontSizeBase200, tokens.lineHeightBase200),
    name: 'Caption1: fontSizeBase200 / lineHeightBase200',
  },
  {
    role: <Title2>{text.number}</Title2>,
    value: pair(tokens.fontSizeHero700, tokens.lineHeightHero700),
    name: 'Title2: fontSizeHero700 / lineHeightHero700',
  },
];

const SIZE_ROWS: TokenRow[] = [
  { role: 'Radius, controls', value: tokens.borderRadiusLarge },
  { role: 'Radius, cards and list groups', value: tokens.borderRadius2XLarge },
  { role: 'Radius, sheets and dialogs', value: tokens.borderRadius3XLarge },
  { role: 'Spacing, XS', value: tokens.spacingHorizontalXS },
  { role: 'Spacing, S', value: tokens.spacingHorizontalS },
  { role: 'Spacing, M', value: tokens.spacingHorizontalM },
  { role: 'Spacing, L', value: tokens.spacingHorizontalL },
  { role: 'Spacing, XL', value: tokens.spacingHorizontalXL },
  { role: 'Spacing, XXL', value: tokens.spacingHorizontalXXL },
  { role: 'Divider and stroke width', value: tokens.strokeWidthThin },
  { role: 'Shadow, menus and toasts', value: tokens.shadow8 },
  { role: 'Shadow, sheets and dialogs', value: tokens.shadow16 },
  { role: 'Motion, presses', value: tokens.durationFast },
  { role: 'Motion, sheets', value: tokens.durationNormal },
];

/** Values with no Fluent token: named constants in `src/ui/tokens.ts`, shown by their constant name. */
const CONSTANT_ROWS: TokenRow[] = [
  { role: 'Tap target, smallest', value: tapTarget, name: 'tapTarget' },
  { role: 'Button height', value: buttonHeight, name: 'buttonHeight' },
  { role: 'Icon tile', value: iconTileSize, name: 'iconTileSize' },
  { role: 'Bottom bar height', value: bottomBarHeight, name: 'bottomBarHeight' },
  { role: 'Room above the bottom bar (its measured height)', value: bottomBarSpace, name: 'bottomBarSpace' },
  { role: 'Variable the bar writes its height to', value: barHeightVar, name: 'barHeightVar' },
  { role: 'Rail width', value: railWidth, name: 'railWidth' },
  { role: 'Sidebar width', value: sidebarWidth, name: 'sidebarWidth' },
  { role: 'Breakpoint, rail', value: breakpointMedium, name: 'breakpointMedium' },
  { role: 'Breakpoint, sidebar and two panes', value: breakpointLarge, name: 'breakpointLarge' },
  { role: 'Action row stacks its buttons under', value: compactActionRowMax, name: 'compactActionRowMax' },
  { role: 'Single-column maximum width', value: contentMaxWidth, name: 'contentMaxWidth' },
  { role: 'List pane width', value: listPaneWidth, name: 'listPaneWidth' },
  { role: 'Detail maximum width', value: detailMaxWidth, name: 'detailMaxWidth' },
];

const TILE_ROWS: TokenRow[] = ICON_TILE_COLOURS.map(name => ({ role: name, value: iconTileColours[name] }));
const GLYPH_ROWS: TokenRow[] = ICON_TILE_COLOURS.map(name => ({
  role: `Glyph on ${name}`,
  value: iconTileGlyphs[name],
  name: `${name}: ${tokenName(iconTileGlyphs[name])}`,
}));

/**
 * The tables on the Tokens docs page. Each one reads its values from the theme it sits in, so the Theme toolbar
 * switches them between light and dark. Nothing here is a hand-copied hex or px value.
 */
const meta = {
  title: 'Docs/Tokens tables',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Colour: Story = {
  render: () => <TokenTable label={text.labels.colour} headings={text.headings} rows={COLOUR_ROWS} swatch />,
};
export const Type: Story = {
  render: () => <TokenTable label={text.labels.type} headings={text.headings} rows={TYPE_ROWS} />,
};
export const SizeAndSpace: Story = {
  render: () => <TokenTable label={text.labels.size} headings={text.headings} rows={SIZE_ROWS} />,
};
export const Constants: Story = {
  render: () => <TokenTable label={text.labels.constants} headings={text.headings} rows={CONSTANT_ROWS} />,
};
export const TileColours: Story = {
  render: () => <TokenTable label={text.labels.tile} headings={text.headings} rows={TILE_ROWS} swatch />,
};
export const GlyphColours: Story = {
  render: () => <TokenTable label={text.labels.glyph} headings={text.headings} rows={GLYPH_ROWS} swatch />,
};
