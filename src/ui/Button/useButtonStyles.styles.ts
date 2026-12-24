import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { buttonHeight, visuallyHiddenSize } from '../tokens';

export const buttonClassNames = { root: 'tl-Button' };

const useStyles = makeStyles({
  root: { minHeight: buttonHeight },
  iconOnly: { minWidth: buttonHeight, maxWidth: buttonHeight },
  // Text inside makes Fluent treat the button as a text button: with a gap after the icon. Undo the gap so the icon
  // stays centred where an icon-only button has it. The 48 px width is fixed, so the wider padding does not matter.
  namedIcon: {
    '& .fui-Button__icon': { marginInlineEnd: tokens.spacingHorizontalNone },
  },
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
