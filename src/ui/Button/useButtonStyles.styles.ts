import { makeStyles, mergeClasses } from '@fluentui/react-components';
import { buttonHeight, visuallyHiddenSize } from '../tokens';

export const buttonClassNames = { root: 'tl-Button' };

const useStyles = makeStyles({
  root: { minHeight: buttonHeight },
  iconOnly: { minWidth: buttonHeight, maxWidth: buttonHeight },
  hiddenName: {
    position: 'absolute',
    width: visuallyHiddenSize,
    height: visuallyHiddenSize,
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
});

export function useButtonStyles(props: { iconOnly: boolean; className?: string | undefined }) {
  const classes = useStyles();
  return {
    hiddenName: classes.hiddenName,
    root: mergeClasses(buttonClassNames.root, classes.root, props.iconOnly && classes.iconOnly, props.className),
  };
}
