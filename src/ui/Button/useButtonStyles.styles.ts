import { makeStyles, mergeClasses } from '@fluentui/react-components';
import { buttonHeight } from '../tokens';

export const buttonClassNames = { root: 'tl-Button' };

const useStyles = makeStyles({
  root: { minHeight: buttonHeight },
  iconOnly: { minWidth: buttonHeight, maxWidth: buttonHeight },
});

export function useButtonStyles(props: { iconOnly: boolean; className?: string | undefined }) {
  const classes = useStyles();
  return {
    root: mergeClasses(buttonClassNames.root, classes.root, props.iconOnly && classes.iconOnly, props.className),
  };
}
