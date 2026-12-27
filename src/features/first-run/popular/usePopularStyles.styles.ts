import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../../ui';

export const popularClassNames = { root: 'tl-Popular', card: 'tl-Popular__card' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalXXL,
  paddingInline: tokens.spacingHorizontalM,
});

const useCardBaseClassName = makeResetStyles({
  marginBottom: tokens.spacingVerticalM,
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
});

const useStyles = makeStyles({
  mirrored: { textAlign: 'right' },
  lead: { color: tokens.colorNeutralForeground2 },
  headerText: { display: 'flex', flexDirection: 'column', flexGrow: '1', minWidth: tokens.spacingHorizontalNone },
  short: { color: tokens.colorNeutralForeground2, fontWeight: tokens.fontWeightRegular },
  facts: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  header: { minHeight: tapTarget },
  advanced: { color: tokens.colorBrandForeground1, fontWeight: tokens.fontWeightBold },
  select: { alignSelf: 'stretch', marginTop: tokens.spacingVerticalM },
});

export function usePopularStyles(props: { mirrored?: boolean; className?: string | undefined } = {}) {
  const root = useRootBaseClassName();
  const card = useCardBaseClassName();
  const s = useStyles();
  return {
    root: mergeClasses(popularClassNames.root, root, props.mirrored && s.mirrored, props.className),
    card: mergeClasses(popularClassNames.card, card),
    lead: s.lead,
    headerText: s.headerText,
    short: s.short,
    facts: s.facts,
    header: s.header,
    advanced: s.advanced,
    select: s.select,
  };
}
