import { makeResetStyles, makeStaticStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../../ui';

export const firstRunClassNames = { root: 'tl-FirstRun', column: 'tl-FirstRun__column' };

/** Page resets the shell gives every screen: no default margin, and padding inside a box's width. */
export const useFirstRunGlobalStyles = makeStaticStyles({
  '*': { boxSizing: 'border-box' },
  'html, body': { margin: '0' },
});

const useRootBaseClassName = makeResetStyles({
  minHeight: '100dvh',
  color: tokens.colorNeutralForeground1,
  fontFamily: tokens.fontFamilyBase,
});

const useColumnBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  maxWidth: contentMaxWidth,
  marginInline: 'auto',
  paddingInline: tokens.spacingHorizontalM,
  paddingBottom: tokens.spacingVerticalXXL,
});

const useStyles = makeStyles({
  // The title band runs to the edges of the column, past its side padding.
  bar: { marginInline: `calc(-1 * ${tokens.spacingHorizontalM})` },
  lead: { color: tokens.colorNeutralForeground2, paddingInline: tokens.spacingHorizontalM },
  tagline: { paddingInline: tokens.spacingHorizontalM },
  mirrored: { textAlign: 'right' },
});

export function useFirstRunStyles(props: { mirrored?: boolean; className?: string | undefined } = {}) {
  const root = useRootBaseClassName();
  const column = useColumnBaseClassName();
  const s = useStyles();
  return {
    root: mergeClasses(firstRunClassNames.root, root, props.className),
    column: mergeClasses(firstRunClassNames.column, column, props.mirrored && s.mirrored),
    bar: s.bar,
    lead: s.lead,
    tagline: s.tagline,
  };
}
