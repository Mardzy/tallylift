import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { buttonHeight, visuallyHiddenSize } from '../tokens';

export const buttonClassNames = { root: 'tl-Button' };

const useStyles = makeStyles({
  root: { minHeight: buttonHeight },
  iconOnly: { minWidth: buttonHeight, maxWidth: buttonHeight },
  // Text inside makes Fluent pad the button like a text button; an icon-only one is padded less, so the icon stays centred.
  namedIcon: { padding: `${tokens.spacingVerticalSNudge} ${tokens.spacingHorizontalSNudge}` },
  hiddenName: {
    position: 'absolute',
    width: visuallyHiddenSize,
    height: visuallyHiddenSize,
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
});

export function useButtonStyles(props: { iconOnly: boolean; namedIcon: boolean; className?: string | undefined }) {
  const classes = useStyles();
  return {
    hiddenName: classes.hiddenName,
    root: mergeClasses(
      buttonClassNames.root,
      classes.root,
      props.iconOnly && classes.iconOnly,
      props.namedIcon && classes.namedIcon,
      props.className,
    ),
  };
}
