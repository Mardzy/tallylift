import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

export const sessionEditorClassNames = {
  root: 'tl-SessionEditor',
  slot: 'tl-SessionEditor__slot',
};

const useRootClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
});

const useStyles = makeStyles({
  input: { minHeight: tapTarget },
  slotBody: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalM,
    width: '100%',
    paddingBlock: tokens.spacingVerticalM,
  },
  slotHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
  },
  slotHeadMirrored: { flexDirection: 'row-reverse' },
  slotTitle: { fontWeight: tokens.fontWeightSemibold, overflowWrap: 'anywhere' },
  slotButtons: { display: 'flex', columnGap: tokens.spacingHorizontalM },
  slotFields: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalM,
  },
  slotFieldsMirrored: { flexDirection: 'row-reverse' },
  slotNote: { color: tokens.colorNeutralForeground2 },
  slotItem: { listStyleType: 'none', paddingInline: tokens.spacingHorizontalM },
});

export function useSessionEditorStyles({
  mirrored = false,
  className,
}: { mirrored?: boolean; className?: string | undefined } = {}) {
  const root = useRootClassName();
  const s = useStyles();
  return {
    root: mergeClasses(sessionEditorClassNames.root, root, className),
    input: s.input,
    slotBody: s.slotBody,
    slotHead: mergeClasses(s.slotHead, mirrored && s.slotHeadMirrored),
    slotTitle: s.slotTitle,
    slotButtons: s.slotButtons,
    slotFields: mergeClasses(s.slotFields, mirrored && s.slotFieldsMirrored),
    slotItem: s.slotItem,
    slotNote: s.slotNote,
  };
}
