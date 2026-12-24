import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui';
import type { NavLayout } from './navModel';

export const navLinkClassNames = { root: 'tl-NavLink', glyph: 'tl-NavLink__glyph' };

// Fluent's Link sets its own display and colour, so the base is a makeStyles class, which merges after it.
const useStyles = makeStyles({
  root: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: tapTarget,
    color: tokens.colorNeutralForeground2,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'none',
    ':hover': { color: tokens.colorNeutralForeground1, textDecorationLine: 'none' },
    // Fluent's Link marks focus with an underline only: a ring is visible on the bar, the rail and the sidebar.
    ':focus-visible': {
      textDecorationLine: 'none',
      outlineStyle: 'solid',
      outlineWidth: tokens.strokeWidthThick,
      outlineColor: tokens.colorStrokeFocus2,
      outlineOffset: `calc(-1 * ${tokens.strokeWidthThick})`,
    },
  },
  // The bar and the rail: the icon over its label. The bar's tabs share its width.
  stacked: { flexDirection: 'column', rowGap: tokens.spacingVerticalXXS, fontSize: tokens.fontSizeBase200 },
  bar: {
    // Fluent's Link resets padding in an atomic class, so the doubled class makes this win by specificity.
    '&.tl-NavLink': { paddingBlock: tokens.spacingVerticalXS },
    flexGrow: '1',
    flexBasis: '0',
    borderTopWidth: tokens.strokeWidthThicker,
    borderTopStyle: 'solid',
    borderTopColor: 'transparent',
  },
  // The rail and the sidebar: the indicator sits on the edge that faces the screen.
  side: {
    borderInlineStartWidth: tokens.strokeWidthThicker,
    borderInlineStartStyle: 'solid',
    borderInlineStartColor: 'transparent',
  },
  // The sidebar: the icon beside its label.
  sidebar: {
    justifyContent: 'flex-start',
    columnGap: tokens.spacingHorizontalM,
    fontSize: tokens.fontSizeBase300,
    borderRadius: tokens.borderRadiusMedium,
    // Fluent's Link resets `padding: 0` in an atomic makeStyles class, so a plain longhand wins only by stylesheet
    // order, which any unrelated component's styles can flip. Doubling the class makes the padding win by specificity.
    '&.tl-NavLink': { paddingInline: tokens.spacingHorizontalM },
  },
  glyph: { display: 'inline-flex', flexShrink: '0', fontSize: tokens.fontSizeBase500 },
  badge: { marginInlineStart: 'auto', display: 'inline-flex' },
  current: { color: tokens.colorNeutralForeground1, backgroundColor: tokens.colorSubtleBackgroundSelected },
  barCurrent: { borderTopColor: tokens.colorBrandBackground },
  sideCurrent: { borderInlineStartColor: tokens.colorBrandBackground },
});

export function useNavLinkStyles(props: { layout: NavLayout; current: boolean; className?: string | undefined }) {
  const classes = useStyles();
  const { layout, current } = props;
  return {
    root: mergeClasses(
      navLinkClassNames.root,
      classes.root,
      layout !== 'sidebar' && classes.stacked,
      layout === 'bar' && classes.bar,
      layout !== 'bar' && classes.side,
      layout === 'sidebar' && classes.sidebar,
      current && classes.current,
      current && layout === 'bar' && classes.barCurrent,
      current && layout !== 'bar' && classes.sideCurrent,
      props.className,
    ),
    glyph: mergeClasses(navLinkClassNames.glyph, classes.glyph),
    badge: classes.badge,
  };
}
