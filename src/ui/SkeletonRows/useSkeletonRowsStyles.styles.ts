import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { iconTileSize, tapTarget } from '../tokens';

export const skeletonRowsClassNames = { root: 'tl-SkeletonRows', row: 'tl-SkeletonRows__row' };

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: tokens.colorNeutralCardBackground,
    borderRadius: tokens.borderRadius2XLarge,
    borderTopWidth: tokens.strokeWidthThin,
    borderRightWidth: tokens.strokeWidthThin,
    borderBottomWidth: tokens.strokeWidthThin,
    borderLeftWidth: tokens.strokeWidthThin,
    borderTopStyle: 'solid',
    borderRightStyle: 'solid',
    borderBottomStyle: 'solid',
    borderLeftStyle: 'solid',
    borderTopColor: tokens.colorNeutralStroke2,
    borderRightColor: tokens.colorNeutralStroke2,
    borderBottomColor: tokens.colorNeutralStroke2,
    borderLeftColor: tokens.colorNeutralStroke2,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalM,
    minHeight: tapTarget,
    paddingTop: tokens.spacingVerticalS,
    paddingBottom: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalL,
  },
  tile: { flexShrink: '0', width: iconTileSize, height: iconTileSize, borderRadius: tokens.borderRadiusCircular },
  lines: { display: 'flex', flexDirection: 'column', flexGrow: '1', rowGap: tokens.spacingVerticalXS },
  title: { width: '60%', height: tokens.lineHeightBase300 },
  secondary: { width: '40%', height: tokens.lineHeightBase200 },
});

export function useSkeletonRowsStyles(props: { className?: string | undefined }) {
  const classes = useStyles();
  return {
    root: mergeClasses(skeletonRowsClassNames.root, classes.root, props.className),
    row: mergeClasses(skeletonRowsClassNames.row, classes.row),
    tile: classes.tile,
    lines: classes.lines,
    title: classes.title,
    secondary: classes.secondary,
  };
}
