import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { compactActionRowMax } from '../tokens';

export const actionRowClassNames = { root: 'tl-ActionRow' };

const compact = `@media (max-width: ${compactActionRowMax})`;

const useBaseClassName = makeResetStyles({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalM,
  rowGap: tokens.spacingVerticalM,
  paddingTop: tokens.spacingVerticalXL,
  [compact]: {
    // The primary first and full width, the others beneath it as text buttons, still 48 px tall.
    flexDirection: 'column-reverse',
    flexWrap: 'nowrap',
    alignItems: 'stretch',
    '& > *': { width: '100%' },
    '& > :not(:last-child)': {
      backgroundColor: tokens.colorTransparentBackground,
      borderTopColor: tokens.colorTransparentStroke,
      borderRightColor: tokens.colorTransparentStroke,
      borderBottomColor: tokens.colorTransparentStroke,
      borderLeftColor: tokens.colorTransparentStroke,
    },
  },
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse', justifyContent: 'flex-end' },
  mirroredCompact: { [compact]: { flexDirection: 'column-reverse' } },
  sticky: {
    position: 'sticky',
    bottom: tokens.spacingVerticalNone,
    paddingBottom: tokens.spacingVerticalL,
    backgroundColor: tokens.colorNeutralBackground1,
  },
});

export function useActionRowStyles(props: { mirrored: boolean; sticky: boolean; className?: string | undefined }) {
  const base = useBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(
      actionRowClassNames.root,
      base,
      props.mirrored && classes.mirrored,
      props.mirrored && classes.mirroredCompact,
      props.sticky && classes.sticky,
      props.className,
    ),
  };
}
