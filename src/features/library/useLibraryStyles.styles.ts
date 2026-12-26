import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth, tapTarget } from '../../ui/tokens';

export const libraryClassNames = {
  root: 'tl-Library',
  controls: 'tl-Library__controls',
  group: 'tl-Library__group',
  hint: 'tl-Library__hint',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  maxWidth: contentMaxWidth,
  paddingInline: tokens.spacingHorizontalM,
  paddingBottom: tokens.spacingVerticalL,
});

const useControlsBaseClassName = makeResetStyles({
  display: 'flex',
  columnGap: tokens.spacingHorizontalM,
  alignItems: 'center',
});

const useStyles = makeStyles({
  mirroredControls: { flexDirection: 'row-reverse' },
  hint: { color: tokens.colorNeutralForeground2, paddingBlock: tokens.spacingVerticalL },
  search: { flexGrow: '1', minWidth: tokens.spacingHorizontalNone, minHeight: tapTarget },
  group: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalXS },
});

export function useLibraryStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const controls = useControlsBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(libraryClassNames.root, root, props.className),
    controls: mergeClasses(libraryClassNames.controls, controls, props.mirrored && classes.mirroredControls),
    search: classes.search,
    hint: mergeClasses(libraryClassNames.hint, classes.hint),
    group: mergeClasses(libraryClassNames.group, classes.group),
  };
}
