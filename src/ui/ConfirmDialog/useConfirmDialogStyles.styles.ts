import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const confirmDialogClassNames = { root: 'tl-ConfirmDialog' };

const useStyles = makeStyles({
  surface: { borderRadius: tokens.borderRadius3XLarge, boxShadow: tokens.shadow16 },
  body: { display: 'flex', flexDirection: 'column' },
  danger: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
    ':hover': {
      color: tokens.colorStatusDangerForeground1,
      borderTopColor: tokens.colorStatusDangerBorder1,
      borderRightColor: tokens.colorStatusDangerBorder1,
      borderBottomColor: tokens.colorStatusDangerBorder1,
      borderLeftColor: tokens.colorStatusDangerBorder1,
    },
  },
});

export function useConfirmDialogStyles(props: { className?: string | undefined }) {
  const classes = useStyles();
  return {
    surface: mergeClasses(confirmDialogClassNames.root, classes.surface, props.className),
    body: classes.body,
    danger: classes.danger,
  };
}
