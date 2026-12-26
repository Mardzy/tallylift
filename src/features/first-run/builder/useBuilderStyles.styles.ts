import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

import { phoneLandscape } from '../../../ui/tokens';

export const builderClassNames = { root: 'tl-Builder', footer: 'tl-Builder__footer' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useFooterBaseClassName = makeResetStyles({
  position: 'sticky',
  bottom: tokens.spacingVerticalNone,
  zIndex: tokens.zIndexContent,
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: tokens.colorNeutralCardBackground,
  paddingBottom: tokens.spacingVerticalM,
  // Phone landscape is too short for a pinned two-row footer: it scrolls with the page, its rows side by side.
  [`@media ${phoneLandscape}`]: {
    position: 'static',
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: tokens.spacingHorizontalL,
  },
});

const useStyles = makeStyles({
  step: { color: tokens.colorNeutralForeground2 },
  mirrored: { textAlign: 'right' },
  names: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalM },
  link: { alignSelf: 'stretch' },
  group: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  list: { margin: tokens.spacingVerticalNone, paddingInlineStart: tokens.spacingHorizontalXXL },
  block: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalM,
    paddingTop: tokens.spacingVerticalM,
    borderTopWidth: tokens.strokeWidthThin,
    borderTopStyle: 'solid',
    borderTopColor: tokens.colorNeutralStroke2,
  },
});

export function useBuilderStyles(props: { mirrored?: boolean; className?: string | undefined } = {}) {
  const root = useRootBaseClassName();
  const footer = useFooterBaseClassName();
  const s = useStyles();
  return {
    root: mergeClasses(builderClassNames.root, root, props.mirrored && s.mirrored, props.className),
    footer: mergeClasses(builderClassNames.footer, footer),
    step: s.step,
    names: s.names,
    link: s.link,
    group: s.group,
    list: s.list,
    block: s.block,
  };
}
