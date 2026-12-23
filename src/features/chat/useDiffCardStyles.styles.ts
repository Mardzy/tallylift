import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const diffCardClassNames = {
  line: 'tl-DiffCard__line',
  remove: 'tl-DiffCard__line--remove',
  add: 'tl-DiffCard__line--add',
  notes: 'tl-DiffCard__notes',
};

const useLineStyles = makeResetStyles({
  display: 'flex',
  gap: tokens.spacingHorizontalS,
});

const useColourStyles = makeStyles({
  remove: { color: tokens.colorStatusDangerForeground1 },
  add: { color: tokens.colorStatusSuccessForeground1 },
});

const useNotesStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  color: tokens.colorNeutralForeground3,
});

/** The − and + lines of a session diff or rotation card, and the notes under them. */
export function useDiffCardStyles() {
  const colours = useColourStyles();
  const line = useLineStyles();
  return {
    remove: mergeClasses(diffCardClassNames.line, diffCardClassNames.remove, line, colours.remove),
    add: mergeClasses(diffCardClassNames.line, diffCardClassNames.add, line, colours.add),
    notes: mergeClasses(diffCardClassNames.notes, useNotesStyles()),
  };
}
